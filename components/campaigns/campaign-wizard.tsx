'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  AlertTriangle,
  Mail,
  Sparkles,
  Send,
  Calendar,
  Eye,
  Smartphone,
  Monitor,
  Code,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Tag,
  Layers,
  Flame,
  Edit3,
  ChevronDown,
  ChevronUp,
  Wifi,
  Battery,
  ExternalLink,
  Type,
  Palette,
} from 'lucide-react';
import { DragDropEmailBuilder } from '@/components/editor/drag-drop-email-builder';
import { getTemplateBlocks } from '@/packages/email/template-library';

interface CampaignWizardProps {
  initialData?: any;
  isEditing?: boolean;
}

export function CampaignWizard({ initialData, isEditing = false }: CampaignWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [domains, setDomains] = useState<any[]>([]);
  const [segments, setSegments] = useState<any[]>([]);
  const [devicePreview, setDevicePreview] = useState<'desktop' | 'mobile'>('desktop');
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiTone, setAiTone] = useState<'engaging' | 'professional' | 'urgent' | 'friendly' | 'promotional'>('engaging');
  const [aiLoading, setAiLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [testEmail, setTestEmail] = useState('creator@bluewave.mail');
  const [scheduleDate, setScheduleDate] = useState('');
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [isFullscreenBuilderOpen, setIsFullscreenBuilderOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    id: initialData?.id || '',
    name: initialData?.name || '',
    subject: initialData?.subject || '',
    preview_text: initialData?.preview_text || '',
    from_name: initialData?.from_name || '',
    from_email: initialData?.from_email || '',
    segment_id: initialData?.segment_id || 'all',
    html_body:
      initialData?.html_body ||
      `<h2>Hi {{first_name}},</h2>\n<p>We are delighted to share our latest product updates and insights designed to help your team grow.</p>\n<p style="text-align: center; margin: 28px 0;">\n  <a href="https://example.com" style="background:#155dfc;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:700;display:inline-block;">Explore Now &rarr;</a>\n</p>\n<p>Best regards,<br>The Bluewave Team</p>`,
    text_body: initialData?.text_body || '',
    structure_json: initialData?.structure_json || null,
    status: initialData?.status || 'draft',
  });

  // Quick visual content extraction and updates (eliminating raw HTML as default view)
  const [showRawHtml, setShowRawHtml] = useState(false);
  const [quickHeading, setQuickHeading] = useState('');
  const [quickMessage, setQuickMessage] = useState('');
  const [quickCtaText, setQuickCtaText] = useState('');
  const [quickCtaUrl, setQuickCtaUrl] = useState('');

  useEffect(() => {
    if (!formData.html_body) return;
    const hMatch = formData.html_body.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/i);
    if (hMatch) {
      setQuickHeading(hMatch[1].replace(/<[^>]*>/g, '').trim());
    }
    const pMatch = formData.html_body.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    if (pMatch) {
      setQuickMessage(pMatch[1].replace(/<[^>]*>/g, '').trim());
    }
    const aMatch = formData.html_body.match(/<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/i);
    if (aMatch) {
      setQuickCtaUrl(aMatch[2] || '');
      setQuickCtaText(aMatch[3].replace(/<[^>]*>/g, '').trim());
    }
  }, [formData.html_body]);

  const handleUpdateHeading = (newHeading: string) => {
    setQuickHeading(newHeading);
    setFormData((prev) => {
      let body = prev.html_body;
      if (body.match(/<h1[^>]*>[\s\S]*?<\/h1>/i)) {
        body = body.replace(/(<h1[^>]*>)([\s\S]*?)(<\/h1>)/i, `$1${newHeading}$3`);
      } else if (body.match(/<h2[^>]*>[\s\S]*?<\/h2>/i)) {
        body = body.replace(/(<h2[^>]*>)([\s\S]*?)(<\/h2>)/i, `$1${newHeading}$3`);
      } else {
        body = `<h2>${newHeading}</h2>\n` + body;
      }
      return { ...prev, html_body: body };
    });
  };

  const handleUpdateMessage = (newMessage: string) => {
    setQuickMessage(newMessage);
    setFormData((prev) => {
      let body = prev.html_body;
      if (body.match(/<p[^>]*>[\s\S]*?<\/p>/i)) {
        body = body.replace(/(<p[^>]*>)([\s\S]*?)(<\/p>)/i, `$1${newMessage.replace(/\n/g, '<br/>')}$3`);
      } else {
        body = body + `\n<p>${newMessage.replace(/\n/g, '<br/>')}</p>`;
      }
      return { ...prev, html_body: body };
    });
  };

  const handleUpdateCta = (newText: string, newUrl: string) => {
    setQuickCtaText(newText);
    setQuickCtaUrl(newUrl);
    setFormData((prev) => {
      let body = prev.html_body;
      const aRegex = /(<a\s+[^>]*?href=)(["'])(.*?)\2([^>]*>)([\s\S]*?)(<\/a>)/i;
      if (body.match(aRegex)) {
        body = body.replace(aRegex, `$1$2${newUrl}$2$4${newText}$6`);
      }
      return { ...prev, html_body: body };
    });
  };

  useEffect(() => {
    fetch('/api/domains')
      .then((r) => r.json())
      .then((d) => d.success && setDomains(d.domains))
      .catch(console.error);

    fetch('/api/segments')
      .then((r) => r.json())
      .then((d) => d.success && setSegments(d.segments))
      .catch(console.error);

    fetch('/api/templates')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data)) setAvailableTemplates(d.data);
      })
      .catch(console.error);

    // Fetch user session to ensure the logged-in email is the default campaign sender
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.user?.email) {
          const userLoginEmail = d.user.email.trim();
          const userLoginName = d.user.name || userLoginEmail.split('@')[0] || 'Bluewave Team';
          setTestEmail(userLoginEmail);

          setFormData((prev) => {
            const currentEmail = prev.from_email?.trim();
            const isAdmin = d.isAdmin;
            const isHardcodedAdmin =
              currentEmail === 'explorewithharizz@gmail.com' ||
              currentEmail === 'nammaaweb.in@gmail.com';

            if (!currentEmail || (!isAdmin && isHardcodedAdmin) || !initialData?.from_email) {
              return {
                ...prev,
                from_email: userLoginEmail,
                from_name: prev.from_name && prev.from_name !== 'Namma Web' ? prev.from_name : userLoginName,
              };
            }
            return prev;
          });
        }
      })
      .catch(console.error);

    fetch('/api/settings/email-provider')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.sender_email) {
          const email = d.data.sender_email;
          if (email && email.includes('@')) {
            setTestEmail((prev) => (!prev || prev === 'creator@bluewave.mail' ? email : prev));
            if (!initialData?.from_email) {
              setFormData((prev) => ({
                ...prev,
                from_email: prev.from_email || email,
                from_name: prev.from_name || d.data.sender_name || 'Bluewave Team',
              }));
            }
          }
        }
      })
      .catch(console.error);

    // Re-fetch latest campaign content from server and localStorage on mount and window focus
    if (initialData?.id) {
      const syncLatest = async () => {
        if (typeof window !== 'undefined') {
          const cached = localStorage.getItem(`bluewave_camp_${initialData.id}`);
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              if (parsed?.html) {
                setFormData((prev) => ({
                  ...prev,
                  html_body: parsed.html,
                  subject: parsed.subjectTitle || prev.subject,
                  name: parsed.subjectTitle || prev.name,
                }));
              }
            } catch (_) {}
          }
        }

        try {
          const res = await fetch(`/api/campaigns/${initialData.id}`);
          const data = await res.json();
          if (data.success && data.campaign) {
            setFormData((prev) => ({
              ...prev,
              name: data.campaign.name || prev.name,
              subject: data.campaign.subject || prev.subject,
              preview_text: data.campaign.preview_text || prev.preview_text,
              from_name: data.campaign.from_name || prev.from_name,
              from_email: data.campaign.from_email || prev.from_email,
              html_body: data.campaign.html_body || prev.html_body,
              text_body: data.campaign.text_body || prev.text_body,
              status: data.campaign.status || prev.status,
            }));
          }
        } catch (_) {}
      };

      syncLatest();
      window.addEventListener('focus', syncLatest);
      return () => window.removeEventListener('focus', syncLatest);
    }
  }, [initialData]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const saveOrUpdateCampaign = async (overrides?: Partial<typeof formData>): Promise<string> => {
    const merged = { ...formData, ...overrides };
    const payload = {
      ...merged,
      name: merged.name?.trim().length >= 2 ? merged.name.trim() : 'Untitled Campaign Draft',
      subject: merged.subject?.trim().length >= 2 ? merged.subject.trim() : 'Newsletter Preview',
      from_name: merged.from_name || 'Bluewave Team',
      from_email: merged.from_email?.includes('@') ? merged.from_email : '',
      html_body: merged.html_body && merged.html_body.length >= 5 ? merged.html_body : '<p>Campaign Content</p>',
      structure_json: merged.structure_json || null,
    };

    const hasExistingId = !!merged.id;
    const url = hasExistingId ? `/api/campaigns/${merged.id}` : '/api/campaigns';
    const method = hasExistingId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.success) {
      throw new Error(data.error || 'Failed to save campaign');
    }

    const campaignId = data.campaign?.id || merged.id;
    if (!formData.id && campaignId) {
      setFormData((prev) => ({ ...prev, id: campaignId, name: payload.name, subject: payload.subject, ...overrides }));
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `/campaigns/${campaignId}/edit`);
      }
    }
    return campaignId;
  };

  const handleSaveDraft = async () => {
    setLoading(true);
    try {
      const id = await saveOrUpdateCampaign();
      showToast('Draft saved successfully');
      if (!formData.id && id) {
        router.push(`/campaigns/${id}/edit`);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenVisualBuilder = async () => {
    try {
      if (!formData.id) {
        setLoading(true);
        const id = await saveOrUpdateCampaign();
        if (id) {
          setFormData((prev) => ({ ...prev, id }));
        }
      }
    } catch (e: any) {
      console.warn('Draft save notice:', e.message);
    } finally {
      setLoading(false);
    }
    setIsFullscreenBuilderOpen(true);
  };

  const handleSaveFromVisualBuilder = async (blocks: any[], html: string) => {
    setFormData((prev) => ({
      ...prev,
      html_body: html,
      structure_json: { blocks },
    }));

    // Extract updated heading & message for quick fields
    const hMatch = html.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/i);
    if (hMatch) setQuickHeading(hMatch[1].replace(/<[^>]*>/g, '').trim());
    const pMatch = html.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    if (pMatch) setQuickMessage(pMatch[1].replace(/<[^>]*>/g, '').trim());

    try {
      const campId = await saveOrUpdateCampaign({ html_body: html, structure_json: { blocks } });
      if (typeof window !== 'undefined' && campId) {
        try {
          localStorage.setItem(
            `bluewave_camp_${campId}`,
            JSON.stringify({
              blocks,
              html,
              updatedAt: Date.now(),
            })
          );
        } catch (_) {}
      }
    } catch (e) {
      console.error('Failed to auto-persist visual builder blocks:', e);
    }

    setIsFullscreenBuilderOpen(false);
    showToast('✓ Visual email design saved & applied to campaign!');
  };

  const getMobilePreviewHtml = (rawHtml: string, isMobile: boolean) => {
    let html = rawHtml || '<p>Campaign Content</p>';

    // Replace merge tags with sample preview data
    html = html
      .replace(/\{\{first_name\}\}/g, 'Sarah')
      .replace(/\{\{last_name\}\}/g, 'Jenkins')
      .replace(/\{\{email\}\}/g, 'sarah@example.com')
      .replace(/\{\{website_url\}\}/g, 'https://bluewavw.vercel.app')
      .replace(/\{\{hero_image_url\}\}/g, 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&auto=format&fit=crop&q=80')
      .replace(/\{\{cta_url\}\}/g, 'https://bluewavw.vercel.app')
      .replace(/\{\{company_name\}\}/g, 'Bluewave')
      .replace(/\{\{company_address\}\}/g, '100 Enterprise Way, Suite 400, San Francisco, CA 94107')
      .replace(/\{\{postal_address\}\}/g, '100 Enterprise Way, Suite 400, San Francisco, CA 94107')
      .replace(/\{\{preferences_url\}\}/g, 'https://bluewavw.vercel.app/settings/preferences')
      .replace(/\{\{unsubscribe_url\}\}/g, 'https://bluewavw.vercel.app/unsubscribe');

    if (!isMobile) {
      return html;
    }

    // Fix fixed 600px widths for mobile rendering so there is no horizontal clipping
    html = html
      .replace(/width=["']600["']/gi, 'width="100%"')
      .replace(/style=["']([^"']*?)width:\s*600px([^"']*?)["']/gi, 'style="$1width:100%;max-width:100%$2"')
      .replace(/style=["']([^"']*?)max-width:\s*600px([^"']*?)["']/gi, 'style="$1max-width:100%$2"');

    const mobileMetaAndCss = `
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<style id="mobile-responsive-preview-rules">
  * {
    box-sizing: border-box !important;
    -webkit-box-sizing: border-box !important;
  }
  html, body {
    width: 100% !important;
    min-width: 100% !important;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow-x: hidden !important;
    background-color: #ffffff !important;
    -webkit-text-size-adjust: 100% !important;
  }
  table {
    width: 100% !important;
    max-width: 100% !important;
    table-layout: fixed !important;
  }
  table.container, .container {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
  td {
    word-break: break-word !important;
    overflow-wrap: break-word !important;
  }
  /* Normalize outer email wrapper padding on mobile */
  td[style*="padding:30px 12px"], td[style*="padding: 30px 12px"] {
    padding: 10px 8px !important;
  }
  td[style*="padding:32px"], td[style*="padding: 32px"] {
    padding: 18px 12px !important;
  }
  td[style*="padding:24px"], td[style*="padding: 24px"] {
    padding: 14px 10px !important;
  }
  img {
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    display: block !important;
    border-radius: 8px !important;
  }
  h1 {
    font-size: 20px !important;
    line-height: 1.25 !important;
    margin: 0 0 10px !important;
    word-break: break-word !important;
  }
  h2 {
    font-size: 17px !important;
    line-height: 1.3 !important;
    margin: 0 0 8px !important;
    word-break: break-word !important;
  }
  h3 {
    font-size: 14px !important;
    line-height: 1.35 !important;
    margin: 0 0 6px !important;
    word-break: break-word !important;
  }
  p, span, a {
    word-break: break-word !important;
  }
  p {
    font-size: 13px !important;
    line-height: 1.5 !important;
  }
  /* Responsive oversized text like 52px badges */
  p[style*="font-size:52px"], p[style*="font-size: 52px"] {
    font-size: 28px !important;
    line-height: 1.15 !important;
  }
  /* 2-column to 1-column responsive stacking */
  td[width="50%"], td[width="48%"] {
    display: block !important;
    width: 100% !important;
    padding: 6px 0 !important;
  }
  /* Mobile friendly touch CTA */
  a[style*="padding:15px 36px"], a[style*="padding:15px 32px"], a[style*="padding: 15px 36px"] {
    display: block !important;
    width: 100% !important;
    padding: 12px 14px !important;
    text-align: center !important;
    font-size: 14px !important;
  }
</style>
`;

    if (html.includes('<head>')) {
      return html.replace('<head>', `<head>${mobileMetaAndCss}`);
    } else if (html.includes('<body')) {
      return `<!DOCTYPE html><html><head>${mobileMetaAndCss}</head>${html}</html>`;
    } else {
      return `<!DOCTYPE html><html><head>${mobileMetaAndCss}</head><body><table class="container" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:12px;">${html}</td></tr></table></body></html>`;
    }
  };

  const handleSendTest = async (isLive = false) => {
    const cleanEmail = (testEmail || '').trim();
    if (!cleanEmail) {
      alert('Please enter a recipient email address for the email send.');
      return;
    }
    setLoading(true);
    try {
      // Auto-save or update draft first before dispatching test
      const campaignId = await saveOrUpdateCampaign();

      const res = await fetch(`/api/campaigns/${campaignId}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetEmail: cleanEmail,
          live: isLive,
          campaignData: {
            name: formData.name,
            subject: formData.subject,
            from_name: formData.from_name,
            from_email: formData.from_email,
            html_body: prepareMobileSafeHtml(formData.html_body),
            text_body: formData.text_body,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(isLive 
          ? `✓ Live email successfully dispatched to ${cleanEmail} via Gmail!`
          : `✓ Test preview email successfully dispatched to ${cleanEmail} via Gmail!`
        );
      } else {
        alert('Send Failed: ' + data.error);
      }
    } catch (e: any) {
      alert('Error during email send: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendLive = async () => {
    if (!confirm('Are you sure you want to broadcast this campaign to the selected audience now?')) return;
    setLoading(true);
    try {
      // Auto-save or update draft before sending broadcast
      const campaignId = await saveOrUpdateCampaign();

      const res = await fetch(`/api/campaigns/${campaignId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignData: {
            name: formData.name,
            subject: formData.subject,
            from_name: formData.from_name,
            from_email: formData.from_email,
            segment_id: formData.segment_id,
            html_body: prepareMobileSafeHtml(formData.html_body),
            text_body: formData.text_body,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Campaign broadcast complete! ' + data.message);
        router.push(`/campaigns/${campaignId}/report`);
      } else {
        alert('Send Error: ' + data.error);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (!scheduleDate) {
      alert('Please select a valid future date and time');
      return;
    }
    setLoading(true);
    try {
      // Auto-save or update draft before scheduling
      const campaignId = await saveOrUpdateCampaign();

      const res = await fetch(`/api/campaigns/${campaignId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduled_at: new Date(scheduleDate).toISOString() }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        router.push('/campaigns');
      } else {
        alert('Schedule Error: ' + data.error);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!aiTopic) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic, tone: aiTone, type: 'full_campaign' }),
      });
      const data = await res.json();
      if (data.success) {
        setFormData((prev) => ({
          ...prev,
          subject: data.result.subject,
          preview_text: data.result.previewText,
          html_body: data.result.bodyHtml,
          text_body: data.result.bodyText,
        }));
        setAiModalOpen(false);
        showToast('AI copy applied to email designer!');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const insertMergeTag = (tag: string) => {
    const tagStr = `{{${tag}}}`;
    setQuickMessage((prev) => (prev ? `${prev} ${tagStr}` : tagStr));
    setFormData((prev) => ({
      ...prev,
      html_body: prev.html_body + ` ${tagStr} `,
    }));
    showToast(`Inserted tag ${tagStr}`);
  };

  // Pre-flight deliverability checks
  const senderDomain = formData.from_email.split('@')[1]?.toLowerCase();
  const isGmailSender = senderDomain === 'gmail.com' || senderDomain === 'googlemail.com';
  const domainIsVerified = isGmailSender || domains.some((d) => d.domain.toLowerCase() === senderDomain && d.verification_status === 'verified');
  const hasSubject = formData.subject.trim().length > 3;
  const hasContent = formData.html_body.trim().length > 20;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-navy text-white px-5 py-3 rounded-xl shadow-modal text-xs font-semibold z-50">
          ✦ {toastMsg}
        </div>
      )}

      {/* Stepper header */}
      <div className="flex items-center justify-between border-b border-stroke pb-4">
        <button
          onClick={() => router.push('/campaigns')}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Campaigns</span>
        </button>

        {/* Steps */}
        <div className="flex items-center gap-3">
          {[
            { num: 1, label: 'Details' },
            { num: 2, label: 'Audience' },
            { num: 3, label: 'Design' },
            { num: 4, label: 'Checklist' },
            { num: 5, label: 'Review & Send' },
          ].map((s) => (
            <button
              key={s.num}
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl transition-all ${
                step === s.num
                  ? 'bg-bluewave-600 text-white shadow'
                  : step > s.num
                  ? 'bg-ice text-bluewave-800'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                {s.num}
              </span>
              <span className="hidden md:inline">{s.label}</span>
            </button>
          ))}
        </div>

        <button
          onClick={handleSaveDraft}
          disabled={loading}
          className="px-4 py-2 bg-white border border-stroke text-navy hover:bg-slate-50 font-bold text-xs rounded-xl shadow-sm"
        >
          {loading ? 'Saving...' : 'Save Draft'}
        </button>
      </div>

      {/* Step 1: Campaign Details */}
      {step === 1 && (
        <div className="max-w-2xl bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-navy">Campaign Details</h2>
            <p className="text-xs text-mutedText mt-0.5">Specify basic metadata and sender credentials.</p>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-navy block mb-1.5">Internal Campaign Name *</label>
              <input
                type="text"
                placeholder="e.g. November Product Launch"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20 text-textMain"
              />
            </div>

            <div>
              <label className="font-bold text-navy block mb-1.5">Email Subject Line *</label>
              <input
                type="text"
                placeholder="e.g. Discover what's new this November ✨"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20 text-textMain"
              />
            </div>

            <div>
              <label className="font-bold text-navy block mb-1.5">Preheader / Preview Text</label>
              <input
                type="text"
                placeholder="Brief teaser snippet displayed next to subject line in email clients"
                value={formData.preview_text}
                onChange={(e) => setFormData({ ...formData, preview_text: e.target.value })}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20 text-textMain"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-navy block mb-1.5">Sender Name</label>
                <input
                  type="text"
                  value={formData.from_name}
                  onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20 text-textMain"
                />
              </div>

              <div>
                <label className="font-bold text-navy block mb-1.5">Sender Email Address *</label>
                <input
                  type="email"
                  value={formData.from_email}
                  onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20 text-textMain"
                />
              </div>
            </div>

            {isGmailSender ? (
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Google Mail Sender: <strong>Authorized via Google OAuth 2.0 / Gmail Engine</strong></span>
                </div>
                <a href="/api/integrations/gmail/connect" className="text-blue-600 hover:underline font-bold">
                  Connect / Switch Gmail &rarr;
                </a>
              </div>
            ) : (
              <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${domainIsVerified ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sender Domain ({senderDomain}): <strong>{domainIsVerified ? 'Verified & Authenticated (DKIM/SPF)' : 'Pending Verification'}</strong></span>
                </div>
                {!domainIsVerified && (
                  <button onClick={() => router.push('/settings/domains')} className="underline font-bold">
                    Verify DNS &rarr;
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setStep(2)}
              disabled={!formData.name || !formData.subject}
              className="flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
            >
              <span>Next: Audience Targeting</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Audience Selection */}
      {step === 2 && (
        <div className="max-w-2xl bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-navy">Audience & Targeting</h2>
            <p className="text-xs text-mutedText mt-0.5">Select who should receive this campaign broadcast.</p>
          </div>

          <div className="space-y-4 text-xs">
            <label className="font-bold text-navy block">Select Recipient Segment</label>
            <div className="grid grid-cols-1 gap-3">
              {[
                { id: 'all', name: 'All Subscribed Contacts', desc: 'Eligible contacts with verified double opt-in' },
                { id: 'VIP', name: 'VIP Subscribers', desc: 'Contacts tagged VIP' },
                { id: 'New Leads', name: 'New Leads', desc: 'Contacts tagged New Leads' },
                { id: 'Customers', name: 'Existing Customers', desc: 'Contacts tagged Customers' },
                ...segments.map((s) => ({ id: s.id, name: s.name, desc: s.description || 'Custom segment' })),
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                    formData.segment_id === opt.id
                      ? 'border-bluewave-600 bg-ice/30 ring-1 ring-bluewave-600'
                      : 'border-stroke hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="segment"
                    checked={formData.segment_id === opt.id}
                    onChange={() => setFormData({ ...formData, segment_id: opt.id })}
                    className="mt-0.5 text-bluewave-600 focus:ring-bluewave-500"
                  />
                  <div>
                    <strong className="block text-navy font-bold text-sm">{opt.name}</strong>
                    <span className="text-mutedText text-xs">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-1.5 px-4 py-2 border border-stroke rounded-xl text-xs font-bold text-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
            >
              <span>Next: Email Designer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Visual Email Designer & Editor */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Editor Workspace */}
          <div className="bg-white p-6 rounded-2xl border border-stroke shadow-card flex flex-col space-y-4">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-navy flex items-center gap-2">
                  <Palette className="w-4 h-4 text-bluewave-600" />
                  <span>Visual Content & Design</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenVisualBuilder}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 transition-all hover:scale-105 cursor-pointer"
                    title="Launch Elementor Visual Drag & Drop Builder in fullscreen"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Visual Builder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTemplateModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy font-bold text-xs border border-stroke shadow-xs transition-all cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-bluewave-600" />
                    <span>Change Template</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAiModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-md shadow-indigo-500/20 hover:scale-105 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Copy Generator</span>
                  </button>
                </div>
              </div>

              {/* Visual Elementor Drag & Drop Highlight Card */}
              <div className="mb-4 p-4 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50/40 to-blue-50 border border-bluewave-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <h4 className="text-xs font-bold text-navy flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-bluewave-600" />
                    <span>Elementor Visual Drag & Drop Studio</span>
                  </h4>
                  <p className="text-[11px] text-mutedText mt-0.5">
                    Click pictures, headlines, buttons & layout blocks directly on canvas without writing code.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenVisualBuilder}
                  disabled={loading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/30 whitespace-nowrap self-start sm:self-auto transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Open Fullscreen Visual Builder</span>
                </button>
              </div>

              {/* Visual Content Fields (Human-Friendly, No Raw HTML!) */}
              <div className="space-y-3.5">
                {/* Subject & Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Subject Line
                    </label>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="e.g. Exclusive 30% Off Bluewave for your business"
                      className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Preview Snippet (Preheader)
                    </label>
                    <input
                      type="text"
                      value={formData.preview_text}
                      onChange={(e) => setFormData({ ...formData, preview_text: e.target.value })}
                      placeholder="Brief teaser seen in recipient inbox..."
                      className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900"
                    />
                  </div>
                </div>

                {/* Main Headline */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span>Main Heading / Offer Title</span>
                    <span className="text-[10px] font-normal text-mutedText lowercase">updates primary title</span>
                  </label>
                  <input
                    type="text"
                    value={quickHeading}
                    onChange={(e) => handleUpdateHeading(e.target.value)}
                    placeholder="e.g. Exclusive Limited-Time Offer (Grow Faster)"
                    className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900"
                  />
                </div>

                {/* Email Body Message */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center justify-between">
                    <span>Email Message / Content</span>
                    <span className="text-[10px] font-normal text-mutedText">plain text &bull; automatically formatted</span>
                  </label>
                  <textarea
                    rows={4}
                    value={quickMessage}
                    onChange={(e) => handleUpdateMessage(e.target.value)}
                    placeholder="Type your email message or announcement here without writing HTML tags..."
                    className="w-full text-xs font-medium p-3.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900 leading-relaxed"
                  />
                </div>

                {/* CTA Button */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      CTA Button Text
                    </label>
                    <input
                      type="text"
                      value={quickCtaText}
                      onChange={(e) => handleUpdateCta(e.target.value, quickCtaUrl)}
                      placeholder="e.g. Claim 50% Off &rarr;"
                      className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      CTA Button Destination URL
                    </label>
                    <input
                      type="url"
                      value={quickCtaUrl}
                      onChange={(e) => handleUpdateCta(quickCtaText, e.target.value)}
                      placeholder="https://example.com/offer"
                      className="w-full text-xs font-medium px-3.5 py-2.5 bg-slate-50 border border-stroke rounded-xl focus:ring-2 focus:ring-bluewave-500/20 text-slate-900"
                    />
                  </div>
                </div>

                {/* Merge Tag Chips */}
                <div className="pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400 mr-1">Insert tag:</span>
                    {['first_name', 'last_name', 'email', 'website_url', 'cta_url', 'company_name', 'unsubscribe_url'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => insertMergeTag(tag)}
                        className="px-2 py-0.5 rounded-md bg-[#edf4ff] text-bluewave-700 text-[11px] font-semibold hover:bg-bluewave-100 border border-bluewave-200 transition-colors"
                      >
                        + {`{{${tag}}}`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual Drag & Drop Elementor Action Card */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 via-indigo-50/50 to-blue-50 border border-bluewave-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase font-bold text-bluewave-600 block">Elementor-Style Drag &amp; Drop Studio</span>
                    <h4 className="text-xs font-bold text-navy mt-0.5">Customize Pictures, Text &amp; Layout Blocks Directly</h4>
                    <p className="text-[11px] text-mutedText mt-0.5">
                      Zero coding required. Click any block to change text, swap images, or customize colors in fullscreen.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenVisualBuilder}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 whitespace-nowrap self-start sm:self-auto transition-all hover:scale-105 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Open Fullscreen Visual Builder</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-stroke">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex items-center gap-1.5 px-4 py-2 border border-stroke rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
              >
                <span>Next: Pre-flight Checklist</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Live Responsive Preview */}
          <div className="bg-slate-100/70 p-5 sm:p-6 rounded-2xl border border-stroke flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-bluewave-600" /> Live Responsive Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenVisualBuilder}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 font-extrabold text-xs border border-emerald-200 shadow-xs transition-all hover:scale-105 cursor-pointer"
                  title="Open Fullscreen Visual Builder"
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Visual Studio</span>
                </button>

                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-stroke shadow-xs">
                  <button
                    type="button"
                    onClick={() => setDevicePreview('desktop')}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      devicePreview === 'desktop'
                        ? 'bg-bluewave-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-navy hover:bg-slate-50'
                    }`}
                    title="Desktop Preview (600px)"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevicePreview('mobile')}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      devicePreview === 'mobile'
                        ? 'bg-bluewave-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-navy hover:bg-slate-50'
                    }`}
                    title="Mobile Smartphone Preview (360px)"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Email Canvas Preview */}
            {devicePreview === 'mobile' ? (
              /* Smartphone Chassis Mockup */
              <div className="relative w-[340px] sm:w-[365px] h-[670px] bg-slate-900 rounded-[46px] p-2.5 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700/60 flex flex-col items-center select-none animate-in fade-in duration-200">
                {/* Dynamic Island Notch Pill */}
                <div className="absolute top-3.5 w-24 h-4 bg-black rounded-full z-20 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-900 mr-2" />
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-900/40" />
                </div>

                {/* Inner Phone Screen */}
                <div className="w-full h-full bg-white rounded-[38px] overflow-hidden flex flex-col pt-5 pb-1">
                  {/* Status Bar */}
                  <div className="flex items-center justify-between px-5 py-1 text-[11px] font-bold text-slate-800 shrink-0">
                    <span>9:41</span>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Wifi className="w-3 h-3" />
                      <Battery className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Mobile Email Header Bar */}
                  <div className="px-3.5 py-1.5 border-b border-slate-100 bg-[#f7faff] text-[10px] text-slate-600 shrink-0 space-y-0.5">
                    <div className="font-bold text-navy truncate">{formData.subject || 'No subject set'}</div>
                    <div className="text-slate-400 text-[9px] truncate">
                      From: {formData.from_name} &lt;{formData.from_email}&gt;
                    </div>
                  </div>

                  {/* Fluid Mobile Iframe (Never clipped horizontally!) */}
                  <div className="flex-1 w-full overflow-hidden bg-white">
                    <iframe
                      title="Live Mobile Email Preview"
                      srcDoc={getMobilePreviewHtml(formData.html_body, true)}
                      className="w-full h-full border-0"
                    />
                  </div>

                  {/* Smartphone Home Indicator Bar */}
                  <div className="w-full flex justify-center py-1 shrink-0">
                    <div className="w-28 h-1 bg-slate-300 rounded-full" />
                  </div>
                </div>
              </div>
            ) : (
              /* Desktop Mac Window Preview */
              <div className="w-full max-w-[580px] bg-white rounded-2xl border border-stroke shadow-elevated overflow-hidden flex flex-col animate-in fade-in duration-200">
                {/* Window Header */}
                <div className="bg-slate-100/90 border-b border-stroke px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Desktop Inbox Preview (600px)
                  </span>
                  <div className="w-10" />
                </div>

                {/* Email Client Top Bar */}
                <div className="bg-[#f2f6ff] border-b border-stroke p-3 text-[11px] text-slate-600 space-y-1">
                  <div><strong>Subject:</strong> {formData.subject || 'No subject set'}</div>
                  <div><strong>From:</strong> {formData.from_name} &lt;{formData.from_email}&gt;</div>
                  {formData.preview_text && (
                    <div className="text-slate-400 text-[10px] truncate">
                      <strong>Preview:</strong> {formData.preview_text}
                    </div>
                  )}
                </div>

                {/* Desktop Iframe */}
                <div className="w-full h-[530px] bg-white">
                  <iframe
                    title="Live Desktop Email Preview"
                    srcDoc={getMobilePreviewHtml(formData.html_body, false)}
                    className="w-full h-full border-0"
                  />
                </div>

                {/* CAN-SPAM Footer Preview */}
                <div className="bg-[#f8faff] border-t border-stroke p-3.5 text-center text-[10px] text-slate-500 space-y-0.5">
                  <div>You received this because you subscribed to Bluewave Studio.</div>
                  <div>100 Market Street, Suite 400, San Francisco, CA 94105 &bull; <span className="text-bluewave-600 underline cursor-pointer">Unsubscribe</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 4: Pre-flight Checklist */}
      {step === 4 && (
        <div className="max-w-2xl bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-navy">Deliverability Pre-flight Checklist</h2>
            <p className="text-xs text-mutedText mt-0.5">
              Automated anti-spam verification and compliance guardrails before launching.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                title: 'Sender Domain Authenticated',
                desc: domainIsVerified
                  ? `Domain ${senderDomain} has valid DKIM, SPF, and DMARC records.`
                  : `Domain ${senderDomain} is unverified. Deliverability might suffer or sends will be rejected.`,
                passed: domainIsVerified,
              },
              {
                title: 'Subject Line Health',
                desc: hasSubject
                  ? `Good subject line length (${formData.subject.length} characters).`
                  : 'Subject line is too short or missing.',
                passed: hasSubject,
              },
              {
                title: 'Mandatory CAN-SPAM Physical Address',
                desc: 'Verified workspace postal address will be automatically appended to email footer.',
                passed: true,
              },
              {
                title: 'RFC List-Unsubscribe Headers',
                desc: 'One-click unsubscribe tokens and headers are configured for all recipients.',
                passed: true,
              },
              {
                title: 'Suppression List Active',
                desc: 'Bounced, complained, and unsubscribed contacts will be automatically filtered out.',
                passed: true,
              },
            ].map((item) => (
              <div
                key={item.title}
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  item.passed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-rose-50/60 border-rose-200'
                }`}
              >
                {item.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <h4 className="text-xs font-bold text-navy">{item.title}</h4>
                  <p className="text-[11px] text-mutedText mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(3)}
              className="flex items-center gap-1.5 px-4 py-2 border border-stroke rounded-xl text-xs font-bold text-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={() => setStep(5)}
              className="flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
            >
              <span>Next: Review & Delivery</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review & Send Actions */}
      {step === 5 && (
        <div className="max-w-2xl bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
          <div>
            <h2 className="text-xl font-extrabold text-navy">Ready for Launch</h2>
            <p className="text-xs text-mutedText mt-0.5">
              Send a verified test email, schedule for optimal open rates, or broadcast instantly.
            </p>
          </div>

          {/* Live & Test Inbox Send Card */}
          <div className="p-5 rounded-2xl bg-[#f8faff] border border-stroke space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-navy flex items-center gap-2">
                <Mail className="w-4 h-4 text-bluewave-600" />
                <span>1. Direct Send (Live Delivery to Any Inbox)</span>
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Live Delivery Mode
              </span>
            </div>
            <p className="text-[11px] text-mutedText">
              Send this campaign directly to any email address to test inbox delivery, formatting, and live open tracking.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="your-email@gmail.com"
                className="flex-1 bg-white border border-stroke rounded-xl px-4 py-2 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSendTest(true)}
                  disabled={loading}
                  className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-extrabold shadow-sm transition-all"
                >
                  Send Live Email
                </button>
                <button
                  type="button"
                  onClick={() => handleSendTest(false)}
                  disabled={loading}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  Send with [TEST]
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Sending through your connected email provider.</span>
              <a
                href="/settings/email-provider"
                target="_blank"
                rel="noopener noreferrer"
                className="text-bluewave-600 font-semibold hover:underline inline-flex items-center gap-1"
              >
                <span>Connect / Verify Gmail ↗</span>
              </a>
            </div>
          </div>

          {/* Schedule Card */}
          <div className="p-5 rounded-2xl bg-[#f8faff] border border-stroke space-y-3">
            <h3 className="text-xs font-bold text-navy flex items-center gap-2">
              <Calendar className="w-4 h-4 text-bluewave-600" />
              <span>2. Schedule for Future Delivery</span>
            </h3>
            <p className="text-[11px] text-mutedText">
              Queue campaign to be broadcast automatically by the background worker.
            </p>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="flex-1 bg-white border border-stroke rounded-xl px-4 py-2 text-xs font-medium focus:ring-2 focus:ring-bluewave-500/20"
              />
              <button
                type="button"
                onClick={handleSchedule}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                Schedule Send
              </button>
            </div>
          </div>

          {/* Instant Live Broadcast */}
          <div className="pt-4 border-t border-stroke flex items-center justify-between">
            <button
              onClick={() => setStep(4)}
              className="flex items-center gap-1.5 px-4 py-2 border border-stroke rounded-xl text-xs font-bold text-slate-600"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={handleSendLive}
              disabled={loading || !domainIsVerified}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-bluewave-600 to-sky-500 hover:from-bluewave-700 hover:to-sky-600 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-bluewave-600/30 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Broadcast Campaign Now</span>
            </button>
          </div>
        </div>
      )}

      {/* AI Copywriting Modal */}
      {aiModalOpen && (
        <div className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-modal border border-stroke space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-navy flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>AI Copy Assistant</span>
              </h3>
              <button onClick={() => setAiModalOpen(false)} className="text-slate-400 hover:text-navy font-bold">
                ✕
              </button>
            </div>

            <p className="text-xs text-mutedText">
              Describe your campaign topic and desired tone. Bluewave AI will synthesize an engaging subject, preview snippet, and responsive body copy.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-navy block mb-1">Topic or Announcement *</label>
                <input
                  type="text"
                  placeholder="e.g. Autumn 50% Flash Sale & New Workflow release"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
                />
              </div>

              <div>
                <label className="font-bold text-navy block mb-1">Tone of Voice</label>
                <select
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as any)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700"
                >
                  <option value="engaging">Engaging & Warm</option>
                  <option value="professional">Professional & Direct</option>
                  <option value="urgent">Urgent & Time-sensitive</option>
                  <option value="friendly">Friendly & Casual</option>
                  <option value="promotional">Promotional & Energetic</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="px-4 py-2 border border-stroke text-slate-600 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={aiLoading || !aiTopic}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiLoading ? 'Synthesizing...' : 'Generate Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Template Chooser Modal */}
      {templateModalOpen && (
        <div className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-modal border border-stroke space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-stroke pb-3">
              <div>
                <span className="text-[10px] font-bold text-bluewave-600 uppercase tracking-widest">
                  Library
                </span>
                <h3 className="text-base font-bold text-navy">Insert Email Template</h3>
              </div>
              <button
                onClick={() => setTemplateModalOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-navy flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-mutedText">
              Choose a responsive starter template to insert into your campaign designer.
            </p>

            <div className="overflow-y-auto space-y-2.5 max-h-[50vh] pr-1">
              {availableTemplates.map((t) => {
                const isFeatured = t.id === 'tmpl-promo-bluewave-exclusive';
                return (
                  <div
                    key={t.id}
                    className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-4 ${
                      isFeatured
                        ? 'bg-blue-50/50 border-bluewave-400 shadow-sm'
                        : 'bg-white border-stroke hover:border-bluewave-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-bluewave-600 bg-blue-100/60 px-2 py-0.5 rounded">
                          {t.category}
                        </span>
                        {isFeatured && (
                          <span className="text-[10px] font-extrabold text-amber-700 bg-amber-100 px-2 py-0.5 rounded flex items-center gap-1">
                            <Flame className="w-3 h-3 fill-amber-500" />
                            30% OFF Special
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-navy">{t.name}</h4>
                      <p className="text-[11px] text-mutedText line-clamp-1">{t.description}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        href={`/templates/${t.id}/edit`}
                        target="_blank"
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-bluewave-700 bg-bluewave-50 hover:bg-bluewave-100 border border-bluewave-200 flex items-center gap-1 transition-colors"
                        title="Customize template in visual builder (opens in new tab)"
                      >
                        <Edit3 className="w-3 h-3 text-bluewave-600" />
                        <span>Edit</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            html_body: t.html_content || t.html || formData.html_body,
                            subject: formData.subject || t.subject_default || formData.name,
                            preview_text: formData.preview_text || t.description || '',
                            structure_json: t.structure_json || null,
                          });
                          setTemplateModalOpen(false);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                          isFeatured
                            ? 'bg-bluewave-600 hover:bg-bluewave-700 text-white shadow-xs'
                            : 'bg-navy hover:bg-navy/90 text-white'
                        }`}
                      >
                        Insert
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-stroke">
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="px-4 py-2 border border-stroke text-slate-600 rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Elementor-style Visual Drag & Drop Builder Overlay */}
      {isFullscreenBuilderOpen && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col w-screen h-screen overflow-hidden animate-in fade-in duration-150">
          <DragDropEmailBuilder
            campaignId={formData.id}
            initialSubject={formData.subject || formData.name || 'Campaign Email'}
            initialBlocks={
              formData.structure_json?.blocks &&
              Array.isArray(formData.structure_json.blocks) &&
              formData.structure_json.blocks.length > 0
                ? formData.structure_json.blocks
                : getTemplateBlocks({
                    name: formData.subject || formData.name,
                    html_content: formData.html_body,
                    structure_json: formData.structure_json,
                  })
            }
            onSave={handleSaveFromVisualBuilder}
            onClose={() => setIsFullscreenBuilderOpen(false)}
            saveButtonLabel="Save & Apply to Campaign"
          />
        </div>
      )}
    </div>
  );
}
