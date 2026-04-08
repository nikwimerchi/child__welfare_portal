/* src/pages/api/chat.ts */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from '@supabase/supabase-js';

// Configuration check: Ensure keys exist before initializing
const GOOGLE_API_KEY = process.env.GEMINI_API_KEY!;
const SB_URL = process.env.SUPABASE_URL!;
const SB_ANON_KEY = process.env.SUPABASE_ANON_KEY!;

if (!GOOGLE_API_KEY || !SB_URL || !SB_ANON_KEY) {
    throw new Error("Missing environment variables. Check your .env file.");
}

const genAI = new GoogleGenerativeAI(GOOGLE_API_KEY);
const supabase = createClient(SB_URL, SB_ANON_KEY);

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    const { messages, childId } = req.body;

    try {
        // 1. Fetch measurement context
        const { data: latestMetrics } = await supabase
            .from('measurements')
            .select('weight, height, recorded_at')
            .eq('child_id', childId)
            .order('recorded_at', { ascending: false })
            .limit(1)
            .maybeSingle(); // Better than .single() if no data exists yet

        const metricsContext = latestMetrics
            ? `Current Child Stats: ${latestMetrics.weight}kg, ${latestMetrics.height}cm (Recorded: ${latestMetrics.recorded_at}).`
            : "No measurement data found for this child yet.";

        // 2. Configure Model with stricter personality
        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            systemInstruction: `You are the CFW Portal Health Assistant. 
        MANDATE: Provide nutritional and growth guidance based ONLY on the provided context.
        CONTEXT: ${metricsContext}
        DISCLAIMER: Clinicians are the primary advisors. Always suggest consulting them for medical changes.
        STYLE: Clear, supportive, and formatted with Markdown (bolding/lists).`,
        });

        // 3. Prepare Chat
        const chatHistory = messages.map((m: any) => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content }],
        }));

        const lastMessage = chatHistory.pop()?.parts[0].text;
        const chat = model.startChat({ history: chatHistory });

        // 4. Execute and Return
        const result = await chat.sendMessage(lastMessage || "");
        const responseText = result.response.text();

        return res.status(200).json({ content: responseText });

    } catch (error) {
        console.error("Gemini/Supabase Error:", error);
        return res.status(500).json({ error: "Service temporarily unavailable." });
    }
}