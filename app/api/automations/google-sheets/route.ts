import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { EmailService } from '@/lib/email-service';
import { generatePersonalizedEmail } from '@/lib/gemini';
import {
  fetchGoogleSheetCSV,
  parseSheetRows,
  analyzeSheetData,
  generateUpdatedCSV,
  saveSheetRowUpdate,
  SheetRow,
} from '@/lib/google-sheets';
import { getTemplateBlocks, STARTER_TEMPLATES } from '@/packages/email/template-library';

export const dynamic = 'force-dynamic';

/**
 * GET: Fetch, parse and analyze a Google Sheet
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sheetUrl = searchParams.get('url');

    if (!sheetUrl || !sheetUrl.trim()) {
      return NextResponse.json({
        success: true,
        data: {
          spreadsheetId: '',
          sheetUrl: '',
          headers: ['Name', 'Mail ID', 'Company', 'Business Information', 'Website', 'Status'],
          rows: [],
          analysis: null,
        },
      });
    }
    const gid = searchParams.get('gid') || '0';

    const { csvText, spreadsheetId, sheetUrl: canonicalUrl } = await fetchGoogleSheetCSV(sheetUrl, gid);
    const { headers, rows } = parseSheetRows(csvText, spreadsheetId);
    const analysis = analyzeSheetData(spreadsheetId, canonicalUrl, rows);

    return NextResponse.json({
      success: true,
      data: {
        spreadsheetId,
        sheetUrl: canonicalUrl,
        headers,
        rows,
        analysis,
      },
    });
  } catch (err: any) {
    console.error('Google Sheets analyze error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to read and analyze Google Sheet',
      },
      { status: 400 }
    );
  }
}

/**
 * POST: Execute automated email sending & scheduling for Google Sheet contacts
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session.userId || !session.workspaceId) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to execute Google Sheets outreach.' },
        { status: 401 }
      );
    }
    const workspaceId = session.workspaceId;

    const body = await req.json();
    const sheetUrl = body.sheetUrl;
    if (!sheetUrl) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid Google Sheet URL to process leads.' },
        { status: 400 }
      );
    }
    const gid = body.gid || '0';
    const sendMode = body.sendMode || 'send_all'; // 'send_all' | 'send_pending' | 'test_single'
    const targetEmail = body.targetEmail?.toLowerCase()?.trim();
    const templateId = body.templateId || 'tmpl-promo-bluewave-exclusive';
    const customSubject = body.customSubject;
    const customHtml = body.customHtml;
    const followUpDays = Number(body.followUpDays) || 3;
    const autoCreateFlow = body.autoCreateFlow !== false;
    const useAiCopywriting = body.useAiCopywriting !== false;
    const valueProposition = body.valueProposition || '30% revenue growth with automated marketing and cold outreach';
    const customPrompt = body.customPrompt || '';

    // 1. Fetch & parse live sheet
    const { csvText, spreadsheetId, sheetUrl: canonicalUrl } = await fetchGoogleSheetCSV(sheetUrl, gid);
    const { headers, rows } = parseSheetRows(csvText, spreadsheetId);

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No contact rows found in the spreadsheet.' },
        { status: 400 }
      );
    }

    // 2. Resolve template / email body
    let finalHtml = customHtml;
    let finalSubject = customSubject;

    if (!finalHtml) {
      const template = await db.getTemplate(templateId, workspaceId);
      if (template) {
        finalSubject = finalSubject || template.subject_default || template.name;
        if (template.html_content) {
          finalHtml = template.html_content;
        }
      }
    }

    if (!finalHtml) {
      // Fallback to featured promo template
      const promoTmpl = STARTER_TEMPLATES.find((t) => t.id === 'tmpl-promo-bluewave-exclusive');
      finalSubject = finalSubject || 'A special Bluewave offer is waiting for you, {{first_name}} | 30% Off';
      finalHtml = promoTmpl?.html_content || '<h1>Exclusive Bluewave Offer</h1><p>Hi {{first_name}}, save 30% today!</p>';
    }

    // 3. Resolve sender details
    const providerConfig = await db.getEmailProvider(workspaceId);
    const fromName = providerConfig?.sender_name || 'Bluewave Outreach';
    const fromEmail = providerConfig?.sender_email || (session as any).email || 'outreach@bluewave.mail';

    // 4. Determine target rows based on sendMode
    let targets: SheetRow[] = [];
    if (sendMode === 'test_single') {
      targets = rows.filter((r) => !targetEmail || r.email.toLowerCase() === targetEmail);
      if (targets.length === 0 && rows.length > 0) {
        targets = [rows[0]]; // fallback to first row if targetEmail wasn't matched
      }
    } else if (sendMode === 'send_pending') {
      targets = rows.filter((r) => {
        const s = r.sentStatus.toLowerCase();
        return !s || (!s.includes('sent') && !s.includes('delivered') && !s.includes('2026'));
      });
    } else {
      // send_all
      targets = [...rows];
    }

    if (targets.length === 0) {
      return NextResponse.json(
        {
          success: true,
          message: 'No contacts met the sending criteria (all may already be sent).',
          results: [],
        },
        { status: 200 }
      );
    }

    // 5. Send automated emails
    const nowIso = new Date().toISOString();
    const sentDateFormatted = nowIso.replace('T', ' ').substring(0, 16);
    const followUpDateStr = new Date(Date.now() + followUpDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const results: Array<{
      name: string;
      email: string;
      success: boolean;
      status: string;
      error?: string;
      messageId?: string;
    }> = [];

    const rowUpdates: Record<
      string,
      {
        sentStatus: string;
        failedReason: string;
        followUpDate: string;
        repliedStatus: string;
      }
    > = {};

    for (const contact of targets) {
      try {
        // Ensure contact exists in database for unified tracking
        let existingContact = await db.getContactByEmail(workspaceId, contact.email);
        if (!existingContact) {
          existingContact = await db.createContact({
            workspace_id: workspaceId,
            email: contact.email,
            first_name: contact.name,
            status: 'subscribed',
            tags: ['google-sheets-lead'],
            custom_fields: { source: 'google_sheet', spreadsheetId },
          });
        }

        // 1. Analyze lead profile (Name, Company, Business Info) and draft personalized email with Gemini AI
        let personalizedSubject = finalSubject;
        let personalizedHtml = finalHtml;
        let aiReasoning = '';

        if (useAiCopywriting) {
          try {
            const aiGenerated = await generatePersonalizedEmail(
              {
                name: contact.name,
                email: contact.email,
                company: contact.company,
                businessInfo: contact.businessInfo || contact.raw?.['info'] || contact.raw?.['Business Information'] || '',
                website: contact.website || '',
                customInfo: contact.customInfo || '',
              },
              {
                senderCompany: fromName || 'Bluewave',
                valueProposition,
                customPrompt,
              }
            );

            if (aiGenerated.subject) {
              personalizedSubject = aiGenerated.subject;
            }
            if (aiGenerated.bodyHtml) {
              personalizedHtml = aiGenerated.bodyHtml;
            }
            aiReasoning = aiGenerated.reasoning || '';
          } catch (aiErr: any) {
            console.warn('[Gemini AI] Lead personalization error, fallback to template interpolation:', aiErr?.message);
          }
        }

        // Render any remaining tokens
        personalizedSubject = (personalizedSubject || 'Exclusive Bluewave Offer')
          .replace(/\{\{first_name\}\}/g, contact.name)
          .replace(/\{\{name\}\}/g, contact.name)
          .replace(/\{\{company_name\}\}/g, contact.company || 'your company');

        personalizedHtml = (personalizedHtml || '')
          .replace(/\{\{first_name\}\}/g, contact.name)
          .replace(/\{\{name\}\}/g, contact.name)
          .replace(/\{\{email\}\}/g, contact.email);

        const sendRes = await EmailService.sendEmail({
          workspaceId,
          fromName,
          fromEmail,
          toEmail: contact.email,
          subject: personalizedSubject,
          htmlBody: personalizedHtml,
          unsubscribeUrl: 'https://bluewavw.vercel.app/unsubscribe/preview',
          isTest: false,
          recipientData: {
            first_name: contact.name,
            company: contact.company,
            tags: ['google-sheets-lead'],
          },
        });

        if (sendRes.success) {
          results.push({
            name: contact.name,
            email: contact.email,
            success: true,
            status: 'sent',
            messageId: sendRes.messageId,
            subject: personalizedSubject,
            aiReasoning,
          });

          const updateObj = {
            initialEmailStatus: 'SENT',
            initialEmailDate: sentDateFormatted,
            followUp1Status: 'SCHEDULED',
            followUp1Date: followUpDateStr,
            sentStatus: sentDateFormatted,
            failedReason: '',
            followUpDate: followUpDateStr,
            repliedStatus: contact.repliedStatus || 'Pending',
            leadStatus: 'PENDING',
            aiSummary: aiReasoning || `Gemini drafted & sent cold email to ${contact.name}`,
          };
          rowUpdates[contact.email.toLowerCase()] = updateObj;
          saveSheetRowUpdate(spreadsheetId, contact.email, updateObj);
        } else {
          results.push({
            name: contact.name,
            email: contact.email,
            success: false,
            status: 'failed',
            error: sendRes.error,
          });

          const updateObj = {
            initialEmailStatus: 'FAILED',
            sentStatus: contact.sentStatus || 'Failed',
            failedReason: sendRes.error || 'Send rejected',
            followUpDate: '',
            repliedStatus: contact.repliedStatus || '',
            leadStatus: 'FAILED',
          };
          rowUpdates[contact.email.toLowerCase()] = updateObj;
          saveSheetRowUpdate(spreadsheetId, contact.email, updateObj);
        }
      } catch (err: any) {
        results.push({
          name: contact.name,
          email: contact.email,
          success: false,
          status: 'failed',
          error: err.message || 'Dispatch error',
        });

        const updateObj = {
          initialEmailStatus: 'FAILED',
          sentStatus: 'Failed',
          failedReason: err.message || 'Dispatch error',
          followUpDate: '',
          repliedStatus: '',
          leadStatus: 'FAILED',
        };
        rowUpdates[contact.email.toLowerCase()] = updateObj;
        saveSheetRowUpdate(spreadsheetId, contact.email, updateObj);
      }
    }

    // 6. Generate updated CSV string for export/copy
    const updatedCSV = generateUpdatedCSV(headers, rows, rowUpdates);

    // 7. Auto-create or register automation flow in database
    let createdFlowId: string | null = null;
    if (autoCreateFlow) {
      try {
        const flowName = `Google Sheet Automation: ${targets.length} Leads (${new Date().toLocaleDateString()})`;
        const newFlow = await db.createAutomationFlow({
          workspace_id: workspaceId,
          name: flowName,
          description: `Automatically analyzes and emails contacts from connected Google Sheet: ${spreadsheetId}`,
          trigger_type: 'google_sheets_sync',
          trigger_config: {
            sheet_url: canonicalUrl,
            spreadsheet_id: spreadsheetId,
            last_run_at: nowIso,
            total_sent: results.filter((r) => r.success).length,
            follow_up_days: followUpDays,
          },
          status: 'active',
          graph: {
            nodes: [
              {
                id: 'node-sheet-source',
                type: 'trigger',
                data: {
                  label: `Google Sheet: ${spreadsheetId.substring(0, 8)}... (${targets.length} Leads)`,
                  config: { sheetUrl: canonicalUrl },
                },
              },
              {
                id: 'node-send-promo',
                type: 'send_email',
                data: {
                  label: `Send: ${finalSubject.substring(0, 32)}...`,
                  config: { templateId, fromEmail },
                },
              },
              {
                id: 'node-delay-followup',
                type: 'wait',
                data: {
                  label: `Wait ${followUpDays} Days for Reply`,
                  config: { days: followUpDays },
                },
              },
              {
                id: 'node-check-reply',
                type: 'condition',
                data: {
                  label: 'If No Reply, Send Follow-up Offer',
                  config: { condition: 'replied === false' },
                },
              },
            ],
            edges: [
              { id: 'e1', source: 'node-sheet-source', target: 'node-send-promo' },
              { id: 'e2', source: 'node-send-promo', target: 'node-delay-followup' },
              { id: 'e3', source: 'node-delay-followup', target: 'node-check-reply' },
            ],
          },
        });
        createdFlowId = newFlow.id;
      } catch (flowErr) {
        console.warn('Could not auto-create automation flow record:', flowErr);
      }
    }

    const successfulCount = results.filter((r) => r.success).length;
    const failedCount = results.filter((r) => !r.success).length;

    return NextResponse.json({
      success: true,
      message: `Processed ${targets.length} contact(s): ${successfulCount} sent successfully, ${failedCount} failed.`,
      spreadsheetId,
      sheetUrl: canonicalUrl,
      successfulCount,
      failedCount,
      results,
      updatedCSV,
      createdFlowId,
      sentDate: sentDateFormatted,
      followUpDate: followUpDateStr,
    });
  } catch (err: any) {
    console.error('Google Sheets send error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to process Google Sheet email automation',
      },
      { status: 500 }
    );
  }
}
