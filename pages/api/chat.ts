import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

type ChatMessage = {
    role: 'user' | 'assistant';
    content: string;
};

const getEnv = () => {
    const googleApiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

    if (!googleApiKey || !supabaseUrl || !supabaseAnonKey) {
        throw new Error('Missing GEMINI_API_KEY, SUPABASE_URL, or SUPABASE_ANON_KEY.');
    }

    return { googleApiKey, supabaseUrl, supabaseAnonKey };
};

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        const messages = Array.isArray(body?.messages) ? body.messages as ChatMessage[] : [];
        const childId = body?.childId;

        if (messages.length === 0) {
            return res.status(400).json({ error: 'At least one chat message is required.' });
        }

        const { googleApiKey, supabaseUrl, supabaseAnonKey } = getEnv();
        const genAI = new GoogleGenerativeAI(googleApiKey);
        const supabase = createClient(supabaseUrl, supabaseAnonKey);

        const { data: latestMetrics } = childId
            ? await supabase
                .from('measurements')
                .select('weight, height, recorded_at')
                .eq('child_id', childId)
                .order('recorded_at', { ascending: false })
                .limit(1)
                .maybeSingle()
            : { data: null };

        const metricsContext = latestMetrics
            ? `Current Child Stats: ${latestMetrics.weight}kg, ${latestMetrics.height}cm (Recorded: ${latestMetrics.recorded_at}).`
            : 'No measurement data found for this child yet.';

        const model = genAI.getGenerativeModel({
            model: 'gemini-1.5-flash',
            systemInstruction: `You are the CFW Portal Health Assistant.
MANDATE: Provide nutritional and growth guidance based ONLY on the provided context.
CONTEXT: ${metricsContext}
DISCLAIMER: Clinicians are the primary advisors. Always suggest consulting them for medical changes.
STYLE: Clear, supportive, and formatted with Markdown.`,
        });

        const chatHistory = messages
            .slice(0, -1)
            .map((message) => ({
                role: message.role === 'user' ? 'user' : 'model',
                parts: [{ text: message.content }],
            }));

        const lastMessage = messages[messages.length - 1]?.content;
        const chat = model.startChat({ history: chatHistory });
        const result = await chat.sendMessage(lastMessage || '');

        return res.status(200).json({ content: result.response.text() });
    } catch (error) {
        console.error('Gemini/Supabase Error:', error);
        return res.status(500).json({ error: 'Service temporarily unavailable.' });
    }
}