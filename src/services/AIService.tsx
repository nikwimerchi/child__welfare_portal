import OpenAI from 'openai';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export class AIService {
    private openai: OpenAI;

    constructor() {
        const apiKey = import.meta.env.VITE_OPENAI_API_KEY || '';
        if (!apiKey) {
            console.warn('OpenAI API key not found. AI features will not work.');
        }
        this.openai = new OpenAI({
            apiKey: apiKey,
            dangerouslyAllowBrowser: true, // Only if using client-side
        });
    }

    async sendMessage(messages: Message[], childId?: string): Promise<string> {
        try {
            // Use the server-side API endpoint
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messages, childId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to get AI response');
            }

            return data.content || '';
        } catch (error) {
            console.error('AI Service Error:', error);
            throw error;
        }
    }

    async sendMessageDirect(messages: Message[]): Promise<string> {
        try {
            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: messages.map((msg) => ({
                    role: msg.role === 'user' ? 'user' : 'assistant',
                    content: msg.content,
                })),
                temperature: 0.7,
                max_tokens: 1000,
            });

            return completion.choices[0]?.message?.content || '';
        } catch (error) {
            console.error('Direct AI Service Error:', error);
            throw error;
        }
    }
}

export const aiService = new AIService();