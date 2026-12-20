// AI Copywriting Engine with Contextual Intelligent Suggestions

export interface GenerateCopyOptions {
  topic: string;
  tone?: 'engaging' | 'professional' | 'urgent' | 'friendly' | 'promotional';
  audience?: string;
  type: 'subject_line' | 'email_body' | 'full_campaign';
}

export interface GeneratedCopyResult {
  subject: string;
  previewText: string;
  bodyHtml: string;
  bodyText: string;
}

export async function generateAICopy(options: GenerateCopyOptions): Promise<GeneratedCopyResult> {
  const { topic, tone = 'engaging', audience = 'subscribers' } = options;

  // If external AI key is available, we could call Google Gemini or OpenAI:
  if (process.env.AI_API_KEY && process.env.AI_API_KEY.length > 5) {
    try {
      // Future pluggable LLM call
    } catch (e) {
      console.warn('AI API error, falling back to built-in generator:', e);
    }
  }

  // Built-in intelligent copy generation engine
  const toneMap: Record<string, { subjectPrefix: string; style: string }> = {
    engaging: { subjectPrefix: '✨ ', style: 'warm, conversational, and inspiring' },
    professional: { subjectPrefix: 'Notice: ', style: 'direct, crisp, and informative' },
    urgent: { subjectPrefix: '⚡ Last chance: ', style: 'action-oriented and time-sensitive' },
    friendly: { subjectPrefix: 'Hey {{first_name}}, ', style: 'casual, authentic, and inviting' },
    promotional: { subjectPrefix: '🎉 Special offer: ', style: 'exciting, value-focused, and rewarding' },
  };

  const selectedTone = toneMap[tone] || toneMap.engaging;

  const subject = `${selectedTone.subjectPrefix}${capitalize(topic)}`;
  const previewText = `Read our latest update on ${topic} crafted especially for you.`;

  const bodyHtml = `<h2>Hello {{first_name}},</h2>
<p>We're thrilled to share our latest thoughts regarding <strong>${escapeHtml(topic)}</strong>.</p>
<p>Our mission is to help you create better connections and elevate your audience engagement with precision and care.</p>
<div style="background: #f0f6ff; border-left: 4px solid #155dfc; padding: 16px; margin: 24px 0; border-radius: 4px;">
  <p style="margin: 0; font-weight: 600; color: #071c44;">Key Highlight:</p>
  <p style="margin: 8px 0 0 0; color: #14284b;">Explore how you can implement these strategies right now to see noticeable improvements in deliverability and click-through rates.</p>
</div>
<p style="text-align: center; margin: 32px 0;">
  <a href="https://example.com/learn-more" style="background: #155dfc; color: #ffffff; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 700; display: inline-block;">
    Read Full Story &rarr;
  </a>
</p>
<p>We'd love to hear your thoughts. Reply directly to this email to share your feedback!</p>
<p>Warm regards,<br><strong>The {{campaign_name|Bluewave}} Team</strong></p>`;

  const bodyText = `Hello {{first_name}},\n\nWe're thrilled to share our latest update on ${topic}.\n\nExplore how to implement these strategies right now.\n\nRead more at: https://example.com/learn-more\n\nWarm regards,\nThe {{campaign_name|Bluewave}} Team`;

  return {
    subject,
    previewText,
    bodyHtml,
    bodyText,
  };
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m] || m));
}
