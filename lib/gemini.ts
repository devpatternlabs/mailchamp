// Google Gemini AI Engine for Intelligent Outreach & Response Classification
import { GoogleGenAI } from '@google/genai';

export type ReplyClassification =
  | 'INTERESTED'
  | 'NOT INTERESTED'
  | 'NEED MORE INFORMATION'
  | 'MEETING REQUESTED'
  | 'PRICE ENQUIRY'
  | 'FOLLOW-UP LATER'
  | 'OUT OF OFFICE'
  | 'UNSUBSCRIBE'
  | 'UNKNOWN';

export interface LeadInfo {
  name: string;
  email: string;
  company?: string;
  businessInfo?: string;
  website?: string;
  customInfo?: string;
}

export interface GeneratedEmail {
  subject: string;
  bodyText: string;
  bodyHtml: string;
  reasoning?: string;
}

export interface ClassificationResult {
  classification: ReplyClassification;
  summary: string;
  confidence: number;
  isOutOfOffice: boolean;
  recommendedAction: string;
}

/**
 * Returns an instance of GoogleGenAI using GEMINI_API_KEY from environment.
 */
function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  try {
    return new GoogleGenAI({ apiKey });
  } catch (err) {
    console.warn('[Gemini] Failed to initialize GoogleGenAI client:', err);
    return null;
  }
}

/**
 * Generates a hyper-personalized cold outreach email based on lead business information.
 */
export async function generatePersonalizedEmail(
  lead: LeadInfo,
  context?: {
    senderCompany?: string;
    valueProposition?: string;
    customPrompt?: string;
    tone?: string;
  }
): Promise<GeneratedEmail> {
  const client = getGenAIClient();
  const senderCompany = context?.senderCompany || 'Bluewave';
  const valueProp = context?.valueProposition || '30% revenue growth with automated marketing and lead generation';
  const tone = context?.tone || 'professional, warm, and value-focused';

  const systemPrompt = `You are a world-class B2B copywriter and outreach strategist for ${senderCompany}.
Your task is to write a highly compelling, personalized cold email to a potential client based on their details.
Never sound like generic spam. Focus on their specific business, offer clear value, and end with a soft call-to-action (e.g., a brief 10-minute chat).

Lead Details:
- Name: ${lead.name || 'Business Leader'}
- Email: ${lead.email}
- Company: ${lead.company || lead.name || 'your company'}
- Business Info / Products: ${lead.businessInfo || 'modern digital services and solutions'}
- Website: ${lead.website || 'not provided'}
- Custom Details: ${lead.customInfo || 'none'}

Value Proposition: ${valueProp}
Tone: ${tone}

Return your answer strictly in valid JSON format with three fields:
{
  "subject": "Clear, relevant, low-friction subject line (under 9 words, no spam triggers)",
  "bodyText": "Crisp plain text email body (under 130 words, 3-4 short paragraphs)",
  "bodyHtml": "Clean HTML formatted email body with <p>, <strong>, and a subtle CTA button",
  "reasoning": "Brief 1-sentence explanation of why this angle appeals to this lead"
}`;

  if (client) {
    try {
      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: context?.customPrompt ? `${systemPrompt}\n\nUser Instruction: ${context.customPrompt}` : systemPrompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      });

      const text = response.text || '';
      const parsed = JSON.parse(text);
      if (parsed.subject && (parsed.bodyHtml || parsed.bodyText)) {
        return {
          subject: parsed.subject,
          bodyText: parsed.bodyText || parsed.subject,
          bodyHtml: parsed.bodyHtml || `<p>${parsed.bodyText}</p>`,
          reasoning: parsed.reasoning || 'Personalized based on company profile',
        };
      }
    } catch (err: any) {
      console.warn('[Gemini] API generation error, using intelligent fallback generator:', err?.message || err);
    }
  }

  // Intelligent Fallback Generator when API key is not configured or rate-limited
  const firstName = lead.name ? lead.name.split(' ')[0] : 'there';
  const companyName = lead.company || lead.name || 'your business';
  const businessFocus = lead.businessInfo ? lead.businessInfo.toLowerCase() : 'your ongoing projects';

  const subject = `Quick question regarding ${companyName}'s growth`;
  const bodyText = `Hi ${firstName},\n\nI was reviewing what ${companyName} is building in ${businessFocus} and wanted to reach out.\n\nAt ${senderCompany}, we help teams like yours scale customer acquisition and automate outreach without adding overhead. Most of our partners see an immediate 30% uplift in qualified pipeline within 30 days.\n\nWould you be open to a 10-minute introductory call this Thursday to see how we could support ${companyName}?\n\nBest regards,\nThe ${senderCompany} Team`;

  const bodyHtml = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 580px;">
  <p>Hi <strong>${firstName}</strong>,</p>
  <p>I was reviewing what <strong>${companyName}</strong> is building in <em>${businessFocus}</em> and wanted to reach out directly.</p>
  <p>At <strong>${senderCompany}</strong>, we help forward-thinking teams scale their customer acquisition and automate client workflows without expanding headcount. Our partners typically achieve a <strong>30% uplift in qualified conversions</strong> in their first month.</p>
  <p style="margin: 24px 0;">
    <a href="https://bluewavw.vercel.app/calendar" style="background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">
      Schedule a 10-Minute Intro &rarr;
    </a>
  </p>
  <p>Looking forward to connecting!</p>
  <p style="color: #64748b; font-size: 13px; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
    Best regards,<br/><strong>The ${senderCompany} Team</strong><br/>
    <a href="https://bluewavw.vercel.app" style="color: #2563eb; text-decoration: none;">bluewavw.vercel.app</a>
  </p>
</div>`;

  return {
    subject,
    bodyText,
    bodyHtml,
    reasoning: `Tailored for ${companyName} focusing on ${businessFocus}`,
  };
}

/**
 * Generates follow-up sequence emails for Day 3, Day 8, Day 15 stages.
 */
export async function generateFollowUpEmail(
  stage: number,
  lead: LeadInfo,
  initialSubject: string,
  previousContent?: string,
  senderCompany: string = 'Bluewave'
): Promise<GeneratedEmail> {
  const client = getGenAIClient();
  const firstName = lead.name ? lead.name.split(' ')[0] : 'there';
  const companyName = lead.company || lead.name || 'your team';

  const stagePrompts: Record<number, string> = {
    1: 'Gentle bump (Follow-up 1 after 3 days). Acknowledge they might be busy, share a quick case study or statistic, and keep it friendly under 75 words.',
    2: 'Value-add follow-up (Follow-up 2 after 5 additional days). Share a specific tactic or resource that can help their business right now.',
    3: 'Final courtesy follow-up (Follow-up 3 after 7 additional days). Politely check if this is not a priority right now, leaving the door open for future collaboration.',
  };

  const stagePrompt = stagePrompts[stage] || stagePrompts[1];

  if (client) {
    try {
      const prompt = `You are a courteous B2B sales development expert for ${senderCompany}.
Generate Follow-up #${stage} for lead ${lead.name} at ${companyName}.
Original Subject: "${initialSubject}"
Strategy for this stage: ${stagePrompt}
Tone: Concise, respectful, professional.

Return strictly JSON:
{
  "subject": "Re: ${initialSubject.replace(/^Re:\s*/i, '')}",
  "bodyText": "Follow-up text under 90 words",
  "bodyHtml": "Clean HTML formatted follow-up",
  "reasoning": "Strategy explanation"
}`;

      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.7 },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.subject && (parsed.bodyHtml || parsed.bodyText)) {
        return {
          subject: parsed.subject,
          bodyText: parsed.bodyText,
          bodyHtml: parsed.bodyHtml || `<p>${parsed.bodyText}</p>`,
          reasoning: parsed.reasoning,
        };
      }
    } catch (err: any) {
      console.warn('[Gemini] Follow-up generation error:', err?.message || err);
    }
  }

  // Fallbacks by stage
  const cleanSubject = `Re: ${initialSubject.replace(/^Re:\s*/i, '')}`;
  if (stage === 1) {
    return {
      subject: cleanSubject,
      bodyText: `Hi ${firstName},\n\nJust bumping this to the top of your inbox in case it got buried. We'd love to share how teams similar to ${companyName} are seeing rapid results with Bluewave.\n\nDo you have 5 minutes this week?\n\nBest,\nThe ${senderCompany} Team`,
      bodyHtml: `<p>Hi <strong>${firstName}</strong>,</p><p>Just bumping this to the top of your inbox in case it got buried under a busy week.</p><p>We would love to share how teams similar to <strong>${companyName}</strong> are saving hours every week while accelerating pipeline.</p><p>Do you have 5 minutes for a brief chat?</p><p>Best,<br/><strong>The ${senderCompany} Team</strong></p>`,
      reasoning: 'Polite 3-day reminder with low-friction ask',
    };
  }

  if (stage === 2) {
    return {
      subject: cleanSubject,
      bodyText: `Hi ${firstName},\n\nWanted to share a quick case study: an agency partner recently scaled outreach from Google Sheets to automated personalized campaigns in under 48 hours, saving 15 hours/week.\n\nHappy to share the exact blueprint if you're interested.\n\nCheers,\nThe ${senderCompany} Team`,
      bodyHtml: `<p>Hi <strong>${firstName}</strong>,</p><p>Thought you might find this useful: one of our partners recently automated their entire lead workflow directly from Google Sheets, saving <strong>15+ hours per week</strong> while doubling response rates.</p><p>Happy to share the exact blueprint if this sounds relevant to ${companyName}.</p><p>Cheers,<br/><strong>The ${senderCompany} Team</strong></p>`,
      reasoning: 'Value-driven case study proof point',
    };
  }

  return {
    subject: cleanSubject,
    bodyText: `Hi ${firstName},\n\nI realize you might be focused on other priorities right now, so I won't keep following up.\n\nIf you ever want to explore automating outreach and lead engagement for ${companyName}, feel free to reach out anytime.\n\nWishing you all the best,\nThe ${senderCompany} Team`,
    bodyHtml: `<p>Hi <strong>${firstName}</strong>,</p><p>I realize you may be focused on other high priorities right now, so I will pause my emails here.</p><p>If you ever want to explore how to automate personalized outreach for <strong>${companyName}</strong> in the future, my inbox is always open.</p><p>Wishing you and ${companyName} continuous success!</p><p>Warm regards,<br/><strong>The ${senderCompany} Team</strong></p>`,
    reasoning: 'Polite breakup email respecting their time',
  };
}

/**
 * Classifies an incoming email reply using Gemini AI into the 9 exact required categories.
 */
export async function classifyIncomingReply(
  replyContent: string,
  subject?: string
): Promise<ClassificationResult> {
  const client = getGenAIClient();

  // Check for obvious Out of Office autoreplies first
  const lower = replyContent.toLowerCase();
  const isOoo =
    lower.includes('out of the office') ||
    lower.includes('out of office') ||
    lower.includes('automatic reply') ||
    lower.includes('auto-reply') ||
    lower.includes('on annual leave') ||
    lower.includes('vacation responder') ||
    lower.includes('i am currently away');

  if (isOoo) {
    return {
      classification: 'OUT OF OFFICE',
      summary: 'Recipient is currently out of the office / on leave.',
      confidence: 0.98,
      isOutOfOffice: true,
      recommendedAction: 'Schedule follow-up after return date or pause sequence.',
    };
  }

  // Check for clear unsubscribe keywords
  if (
    lower.includes('unsubscribe') ||
    lower.includes('remove me') ||
    lower.includes('stop emailing') ||
    lower.includes('take me off') ||
    lower.includes('do not contact')
  ) {
    return {
      classification: 'UNSUBSCRIBE',
      summary: 'Lead explicitly requested removal or unsubscribe.',
      confidence: 0.99,
      isOutOfOffice: false,
      recommendedAction: 'Immediately suppress lead and cancel all pending follow-ups.',
    };
  }

  const prompt = `You are an expert sales analyst reviewing an incoming customer email reply to an outreach campaign.
Subject: "${subject || 'Outreach'}"
Reply Content:
"""
${replyContent}
"""

Classify this reply into EXACTLY ONE of the following 9 categories:
1. INTERESTED: Prospect expresses positive interest, wants demo, or says yes.
2. NOT INTERESTED: Prospect politely or firmly declines.
3. NEED MORE INFORMATION: Prospect asks questions, requests details, deck, or brochure.
4. MEETING REQUESTED: Prospect asks for a calendar link, proposes a time, or invites to call.
5. PRICE ENQUIRY: Prospect asks about cost, pricing, packages, or discounts.
6. FOLLOW-UP LATER: Prospect is busy now but asks to reach back out next month/quarter.
7. OUT OF OFFICE: Automated away message or vacation notice.
8. UNSUBSCRIBE: Requests removal, opt-out, or do not contact.
9. UNKNOWN: Irrelevant, empty, or ambiguous response.

Return strictly JSON:
{
  "classification": "ONE OF THE 9 CATEGORIES ABOVE",
  "summary": "1-2 sentence summary of what the lead is saying",
  "confidence": 0.95,
  "isOutOfOffice": false,
  "recommendedAction": "Actionable next step for the sales representative"
}`;

  if (client) {
    try {
      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json', temperature: 0.1 },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.classification) {
        return {
          classification: parsed.classification as ReplyClassification,
          summary: parsed.summary || 'Customer response analyzed.',
          confidence: parsed.confidence || 0.9,
          isOutOfOffice: parsed.classification === 'OUT OF OFFICE',
          recommendedAction: parsed.recommendedAction || 'Review response in dashboard.',
        };
      }
    } catch (err: any) {
      console.warn('[Gemini] Classification API error, using heuristic classifier:', err?.message || err);
    }
  }

  // Negative and Unsubscribe check first
  if (
    lower.includes('not interested') ||
    lower.includes('no thanks') ||
    lower.includes('not looking') ||
    lower.includes('pass on this') ||
    lower.includes('please pass') ||
    lower.includes('no need') ||
    lower.includes('not for us') ||
    lower.includes('already have')
  ) {
    return {
      classification: 'NOT INTERESTED',
      summary: 'Lead politely or firmly declined the proposition.',
      confidence: 0.94,
      isOutOfOffice: false,
      recommendedAction: 'Mark lead as not interested and halt active outreach.',
    };
  }

  // Meeting requested
  if (
    lower.includes('calendar') ||
    lower.includes('meet') ||
    lower.includes('call') ||
    lower.includes('let us talk') ||
    lower.includes("let's talk") ||
    lower.includes('zoom') ||
    lower.includes('google meet') ||
    lower.includes('available on') ||
    lower.includes('free tomorrow')
  ) {
    return {
      classification: 'MEETING REQUESTED',
      summary: 'Lead is proposing or open to scheduling a meeting/call.',
      confidence: 0.92,
      isOutOfOffice: false,
      recommendedAction: 'Send calendar scheduling link immediately.',
    };
  }

  // Price Enquiry
  if (
    lower.includes('price') ||
    lower.includes('cost') ||
    lower.includes('pricing') ||
    lower.includes('quote') ||
    lower.includes('how much') ||
    lower.includes('rates')
  ) {
    return {
      classification: 'PRICE ENQUIRY',
      summary: 'Lead is asking about product pricing, cost structure, or quotes.',
      confidence: 0.9,
      isOutOfOffice: false,
      recommendedAction: 'Send pricing overview and offer custom quote consultation.',
    };
  }

  // Positive interest (after checking not interested)
  if (
    (lower.includes('interested') && !lower.includes('not interested')) ||
    lower.includes('sounds good') ||
    lower.includes('tell me more') ||
    lower.includes('love to') ||
    lower.includes('looks great') ||
    lower.includes('yes please') ||
    lower.includes('send details') ||
    lower.includes('send over') ||
    lower.includes('demo')
  ) {
    return {
      classification: 'INTERESTED',
      summary: 'Lead expressed positive interest in the offering.',
      confidence: 0.88,
      isOutOfOffice: false,
      recommendedAction: 'Engage with tailored value proposition and invite to demo.',
    };
  }

  if (
    lower.includes('how does it work') ||
    lower.includes('more info') ||
    lower.includes('details') ||
    lower.includes('brochure') ||
    lower.includes('deck') ||
    lower.includes('what do you mean') ||
    lower.includes('questions')
  ) {
    return {
      classification: 'NEED MORE INFORMATION',
      summary: 'Lead is curious and asked for additional information or clarification.',
      confidence: 0.86,
      isOutOfOffice: false,
      recommendedAction: 'Provide concise answers to questions and include helpful resource.',
    };
  }

  if (
    lower.includes('next month') ||
    lower.includes('next quarter') ||
    lower.includes('busy right now') ||
    lower.includes('not at this moment') ||
    lower.includes('check back later') ||
    lower.includes('reach out in')
  ) {
    return {
      classification: 'FOLLOW-UP LATER',
      summary: 'Lead requested a follow-up at a future date.',
      confidence: 0.89,
      isOutOfOffice: false,
      recommendedAction: 'Schedule an automated follow-up for the requested timeframe.',
    };
  }

  if (
    lower.includes('not interested') ||
    lower.includes('no thanks') ||
    lower.includes('not looking') ||
    lower.includes('pass') ||
    lower.includes('no need') ||
    lower.includes('already have')
  ) {
    return {
      classification: 'NOT INTERESTED',
      summary: 'Lead declined the proposition.',
      confidence: 0.91,
      isOutOfOffice: false,
      recommendedAction: 'Mark lead as not interested and halt active outreach.',
    };
  }

  return {
    classification: 'UNKNOWN',
    summary: 'Response received but intent was ambiguous or general.',
    confidence: 0.6,
    isOutOfOffice: false,
    recommendedAction: 'Manually review email response in inbox.',
  };
}
