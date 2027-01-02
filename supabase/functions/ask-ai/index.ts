/* supabase/functions/ask-ai/index.ts */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  try {
    const openAiKey = Deno.env.get('OPENAI_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');

    if (!openAiKey) {
      return jsonResponse({ error: 'OPENAI_API_KEY secret is not configured.' }, 500);
    }
    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Supabase environment variables are missing.' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    let payload: any;
    try {
      payload = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400);
    }

    const message = typeof payload?.message === 'string' ? payload.message.trim() : '';
    const childId = typeof payload?.childId === 'string' && payload.childId ? payload.childId : null;
    const history = Array.isArray(payload?.history) ? payload.history.slice(-8) : [];

    if (!message) {
      return jsonResponse({ error: 'Message is required' }, 400);
    }

    let childContext = 'No specific child selected.';
    if (childId) {
      const [childRes, measurementRes] = await Promise.all([
        supabase
          .from('children')
          .select('id, first_name, last_name, dob, sex, district, sector')
          .eq('id', childId)
          .maybeSingle(),
        supabase
          .from('measurements')
          .select('weight, height, muac, recorded_at, status')
          .eq('child_id', childId)
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (childRes.data) {
        const c = childRes.data;
        childContext = JSON.stringify({
          child: {
            name: `${c.first_name} ${c.last_name}`,
            dob: c.dob,
            sex: c.sex,
            location: [c.sector, c.district].filter(Boolean).join(', '),
          },
          latestMeasurement: measurementRes.data ?? null,
        });
      }
    }

    const systemPrompt = [
      'You are a supportive, clear Child Health & Nutrition Wellness Assistant for parents/caregivers.',
      'Give practical, plain-language guidance on child nutrition, growth tracking, and MUAC screening.',
      'Never diagnose medical conditions on your own; recommend prompt clinical care if severe acute malnutrition (MUAC < 11.5 cm) or red-flag symptoms like persistent vomiting, lethargy, or high fever are mentioned.',
      `Context: ${childContext}`,
    ].join(' ');

    const inputItems = [
      ...history
        .filter(
          (m: any) =>
            (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string'
        )
        .map((m: any) => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    const openAiRes = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        instructions: systemPrompt,
        input: inputItems,
        stream: true,
      }),
    });

    if (!openAiRes.ok || !openAiRes.body) {
      const errText = await openAiRes.text();
      return jsonResponse(
        { error: errText || 'OpenAI API request failed' },
        openAiRes.status || 502
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = openAiRes.body!.getReader();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || !trimmed.startsWith('data:')) continue;

              const dataStr = trimmed.slice(5).trim();
              if (dataStr === '[DONE]') continue;

              try {
                const parsed = JSON.parse(dataStr);
                if (
                  parsed?.type === 'response.output_text.delta' &&
                  typeof parsed?.delta === 'string'
                ) {
                  controller.enqueue(encoder.encode(parsed.delta));
                }
              } catch {
                // Ignore non-JSON SSE lines
              }
            }
          }
        } catch (streamErr) {
          controller.error(streamErr);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
      },
    });
  } catch (err: any) {
    console.error('ask-ai unhandled error:', err);
    return jsonResponse({ error: err?.message || 'Internal server error' }, 500);
  }
});