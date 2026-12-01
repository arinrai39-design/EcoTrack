// Supabase Edge Function: classify-waste
// Deploy with:
//   supabase functions deploy classify-waste
//   supabase secrets set GEMINI_API_KEY=your_gemini_api_key

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CATEGORIES = [
  'plastic',
  'organic',
  'paper',
  'ewaste',
  'glass_metal',
  'hazardous',
  'mixed',
];

const VALID_SEVERITIES = ['low', 'medium', 'high', 'critical'];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { imageBase64, mimeType = 'image/jpeg', hint = '' } = await req.json();

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: 'imageBase64 is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Supabase secrets' }),
        {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    const prompt = `You are EcoTrack AI, a campus waste inspection vision assistant.
Analyze the uploaded campus waste photograph and respond ONLY with a valid JSON object matching this exact schema:
{
  "waste_category": "one of: plastic, organic, paper, ewaste, glass_metal, hazardous, mixed",
  "severity": "one of: low, medium, high, critical",
  "confidence": number between 50 and 99,
  "suggested_title": "concise 4-8 word incident title",
  "summary": "1-2 sentence factual description of what waste is visible",
  "disposal_tip": "concise 1 sentence instruction for campus cleaning staff (bin type / PPE / sorting)",
  "detected_items": ["up to 4 short tags"]
}
Optional user context: ${hint || 'None'}.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({ error: 'Gemini API request failed', details: errorText }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      );
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    const sanitized = {
      waste_category: VALID_CATEGORIES.includes(parsed.waste_category)
        ? parsed.waste_category
        : 'mixed',
      severity: VALID_SEVERITIES.includes(parsed.severity) ? parsed.severity : 'medium',
      confidence: Math.min(99, Math.max(50, Number(parsed.confidence) || 84)),
      suggested_title: String(parsed.suggested_title || 'Campus Waste Incident Reported').slice(0, 80),
      summary: String(parsed.summary || 'Waste accumulation detected in uploaded campus photo.'),
      disposal_tip: String(
        parsed.disposal_tip || 'Sort recyclables separately and sanitize surrounding bin area.',
      ),
      detected_items: Array.isArray(parsed.detected_items)
        ? parsed.detected_items.slice(0, 4).map(String)
        : [],
      ai_source: 'Gemini Vision AI (Supabase Edge)',
    };

    return new Response(JSON.stringify(sanitized), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error?.message || 'Unexpected classification error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
