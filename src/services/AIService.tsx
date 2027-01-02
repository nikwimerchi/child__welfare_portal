interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export class AIService {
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

}

export const aiService = new AIService();