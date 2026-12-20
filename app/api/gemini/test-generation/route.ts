import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, company, email, service, info, website, model = 'gemini-2.5-flash', userPrompt, systemPrompt } = body;

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    if (!apiKey) {
      // Heuristic fallback
      return NextResponse.json({
        success: true,
        source: 'heuristic_fallback',
        subject: `Quick idea for ${company || 'your team'}`,
        body: `<p>Hi ${name || 'there'},</p><p>I noticed ${company || 'your company'} is focusing on ${service || info || 'scaling growth'}. At Bluewave, we specialize in high-converting cold outreach workflows with 99.4% deliverability.</p><p>Would you have 5 minutes this Thursday for a quick walkthrough?</p><p>Best regards,<br/><strong>Bluewave Growth Team</strong></p>`,
        tokensUsed: 80,
      });
    }

    const aiClient = new GoogleGenAI({ apiKey });
    const promptText = `${systemPrompt || 'You are an expert B2B copywriter for Bluewave.'}

Task:
${userPrompt || `Write a personalized email for ${name || 'lead'} at ${company || 'company'}. Service: ${service || 'outreach'}. Business Info: ${info || 'growth'}. Website: ${website || 'N/A'}.`}

Return JSON with exact keys "subject" and "body".`;

    const response = await aiClient.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      config: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    });

    let subject = '';
    let emailBody = '';
    const rawText = response.text || '';

    try {
      const parsed = JSON.parse(rawText);
      subject = parsed.subject || '';
      emailBody = parsed.body || '';
    } catch {
      const lines = rawText.split('\n').filter(Boolean);
      subject = lines[0]?.replace(/^Subject:\s*/i, '') || `Partnership with ${company || 'your team'}`;
      emailBody = lines.slice(1).join('\n') || rawText;
    }

    return NextResponse.json({
      success: true,
      source: 'gemini_api',
      subject,
      body: emailBody,
      tokensUsed: response.usageMetadata?.totalTokenCount || 100,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
