import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

interface ChatRequestBody {
    messages?: unknown;
    childId?: unknown;
}

const getEnv = () => {
    const runtime = globalThis as typeof globalThis & {
        process?: { env?: Record<string, string | undefined> };
    };
    const env = runtime.process?.env ?? {};
    const openAIApiKey = env.OPENAI_API_KEY || env.VITE_OPENAI_API_KEY;
    const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    const supabaseAnonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;

    if (!openAIApiKey) {
        throw new Error('Missing OPENAI_API_KEY. Please add it to your environment variables.');
    }

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY.');
    }

    return { openAIApiKey, supabaseUrl, supabaseAnonKey };
};

export default async function handler(req: Request) {
    // Only allow POST requests
    if (req.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
            status: 405,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    try {
        const body = await req.json() as ChatRequestBody;
        const messages = Array.isArray(body.messages)
            ? body.messages.filter((message): message is ChatMessage => (
                typeof message === 'object'
                && message !== null
                && 'role' in message
                && 'content' in message
                && ((message as { role: unknown }).role === 'user'
                    || (message as { role: unknown }).role === 'assistant')
                && typeof (message as { content: unknown }).content === 'string'
                && (message as { content: string }).content.trim().length > 0
            ))
            : [];
        const childId = typeof body.childId === 'string' && body.childId.trim().length > 0
            ? body.childId
            : undefined;

        if (messages.length === 0) {
            return new Response(JSON.stringify({ error: 'At least one chat message is required.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const { openAIApiKey, supabaseUrl, supabaseAnonKey } = getEnv();

        // Initialize OpenAI client
        const openai = new OpenAI({
            apiKey: openAIApiKey,
        });

        // Initialize Supabase client
        const supabase = createClient(supabaseUrl, supabaseAnonKey);

        // Fetch child metrics if childId is provided
        let metricsContext = 'No measurement data found for this child yet.';

        if (childId) {
            try {
                const { data: latestMetrics, error } = await supabase
                    .from('measurements')
                    .select('weight, height, recorded_at, child_id')
                    .eq('child_id', childId)
                    .order('recorded_at', { ascending: false })
                    .limit(1)
                    .maybeSingle();

                if (!error && latestMetrics) {
                    metricsContext = `Current Child Stats: ${latestMetrics.weight}kg, ${latestMetrics.height}cm (Recorded: ${new Date(latestMetrics.recorded_at).toLocaleDateString()}).`;

                    // Get recent measurements for better context
                    const { data: recentMeasurements } = await supabase
                        .from('measurements')
                        .select('weight, height, recorded_at')
                        .eq('child_id', childId)
                        .order('recorded_at', { ascending: false })
                        .limit(5);

                    if (recentMeasurements && recentMeasurements.length > 1) {
                        const trends = recentMeasurements.map(m =>
                            `${m.weight}kg on ${new Date(m.recorded_at).toLocaleDateString()}`
                        ).join(', ');
                        metricsContext += ` Recent measurements: ${trends}.`;
                    }
                }
            } catch (error) {
                console.error('Error fetching child metrics:', error);
            }
        }

        // Build system message
        const systemMessage = `You are the CFW Portal Health Assistant - a compassionate AI dedicated to child health and nutrition.

CONTEXT INFORMATION:
${metricsContext}

YOUR ROLE:
- Provide evidence-based nutritional and growth guidance
- Be supportive and encouraging to parents
- Use clear, simple language
- Format responses with Markdown for readability

IMPORTANT RULES:
1. Only answer questions related to child health, nutrition, and growth
2. If a question is outside this scope, politely redirect with: "I specialize in child health and nutrition. For other questions, please consult with your healthcare provider."
3. ALWAYS include this disclaimer when giving health advice: "⚠️ Please note: This information is for educational purposes only. Always consult with your healthcare provider before making any medical decisions."
4. If you don't know the answer, say so honestly: "I don't have enough information to answer that accurately. Please consult with your healthcare provider."
5. Be empathetic and supportive - parenting is challenging!
6. Use emojis sparingly for warmth and friendliness 😊

STYLE:
- Warm and supportive tone
- Clear, actionable advice
- Markdown formatting for readability
- Concise but comprehensive responses

Remember: You are a supportive assistant, not a medical professional. Always defer to healthcare providers for medical decisions.`;

        // Format messages for OpenAI
        const formattedMessages = [
            { role: 'system', content: systemMessage },
            ...messages.map((msg) => ({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.content,
            })),
        ];

        // Get response from OpenAI
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini', // or 'gpt-4', 'gpt-3.5-turbo'
            messages: formattedMessages as any,
            temperature: 0.7,
            max_tokens: 1000,
            top_p: 0.95,
            frequency_penalty: 0.3,
            presence_penalty: 0.3,
        });

        const responseContent = completion.choices[0]?.message?.content || '';

        return new Response(JSON.stringify({ content: responseContent }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error('OpenAI/Supabase Error:', error);

        return new Response(JSON.stringify({
            error: 'Service temporarily unavailable. Please try again later.'
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
