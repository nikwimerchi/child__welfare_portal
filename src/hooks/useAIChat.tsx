import { useState } from 'react';
import { aiService } from '../services/AIService';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export const useAIChat = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const sendMessage = async (content: string, childId?: string) => {
        try {
            setIsLoading(true);
            setError(null);

            // Add user message
            const userMessage: Message = { role: 'user', content };
            const updatedMessages = [...messages, userMessage];
            setMessages(updatedMessages);

            // Get AI response
            const response = await aiService.sendMessage(updatedMessages, childId);

            // Add assistant message
            const assistantMessage: Message = { role: 'assistant', content: response };
            setMessages(prev => [...prev, assistantMessage]);

            return response;
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to get AI response';
            setError(errorMessage);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    const clearMessages = () => {
        setMessages([]);
        setError(null);
    };

    const getLastMessage = () => {
        return messages[messages.length - 1] || null;
    };

    return {
        messages,
        isLoading,
        error,
        sendMessage,
        clearMessages,
        getLastMessage,
    };
};