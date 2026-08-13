/* src/pages/parent/WellnessAIPage.tsx */
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    BsArrowLeft,
    BsStars,
    BsSend,
    BsRobot,
    BsPersonCircle,
    BsStopCircle
} from 'react-icons/bs';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

// --- Types ---
interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

const WellnessAIPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    // Get childId passed from the Dashboard button
    const childId = location.state?.childId || null;

    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: "Hello! I'm your AI health assistant. Ask me anything about your child's nutrition, growth milestones, or general wellness tips.",
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // --- Auto-scroll to bottom ---
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // --- Send Message Handler ---
    const handleSendMessage = async () => {
        if (!input.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            // NOTE: You will need to create a Supabase Edge Function for this to work
            // For now, we simulate a response or you can uncomment the fetch below

            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            // --- Mock AI Response ---
            const mockResponse = `Thanks for asking! Based on my knowledge, it's important to track your child's growth regularly. 
      ${childId ? "I see you have a specific child selected. I can analyze their data if you provide their latest measurements." : "Please select a child from the dashboard to get specific personalized advice."}`;

            const aiMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: mockResponse,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, aiMessage]);

            /* 
            // --- REAL SUPABASE EDGE FUNCTION CALL ---
            const { data, error } = await supabase.functions.invoke('ask-wellness-ai', {
              body: { 
                message: input, 
                childId: childId 
              },
            });
            if (error) throw error;
            
            const aiMessage: Message = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: data?.response || "I'm sorry, I couldn't process that request right now.",
              timestamp: new Date()
            };
            setMessages(prev => [...prev, aiMessage]);
            */

        } catch (error: any) {
            console.error('AI Error:', error);
            toast.error('Failed to get a response from the AI.');

            // Add error message
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: "I'm having trouble connecting right now. Please try again in a moment.",
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    return (
        <div className="mx-auto max-w-4xl p-4 md:p-6 flex flex-col h-[calc(100vh-100px)]">

            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <button
                    onClick={() => navigate('/parent/dashboard')}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2C3B52] bg-[#1A222C] text-[#8A99AF] transition-colors hover:bg-[#2C3B52] hover:text-white"
                >
                    <BsArrowLeft size={18} />
                </button>
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600/20 text-blue-500">
                        <BsStars size={20} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">AI Wellness Assistant</h2>
                        <p className="text-xs text-[#8A99AF]">Powered by advanced health analytics</p>
                    </div>
                </div>
            </div>

            {/* Chat Area (Card) */}
            <div className="flex flex-col flex-1 rounded-xl border border-[#2C3B52] bg-[#1A222C] overflow-hidden shadow-lg">

                {/* Messages Container */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-[#2C3B52]">
                    {messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                            {/* Avatar */}
                            {msg.role === 'assistant' && (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2C3B52] text-blue-500">
                                    <BsRobot size={16} />
                                </div>
                            )}

                            {/* Message Bubble */}
                            <div
                                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm
                ${msg.role === 'user'
                                        ? 'bg-blue-600 text-white rounded-tr-sm'
                                        : 'bg-[#2C3B52] text-[#E5E7EB] rounded-tl-sm'
                                    }`}
                            >
                                {msg.content}
                            </div>

                            {/* Avatar */}
                            {msg.role === 'user' && (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                                    <BsPersonCircle size={18} />
                                </div>
                            )}
                        </div>
                    ))}

                    {/* Loading Indicator */}
                    {isLoading && (
                        <div className="flex justify-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2C3B52] text-blue-500">
                                <BsRobot size={16} />
                            </div>
                            <div className="rounded-2xl bg-[#2C3B52] px-4 py-3 text-[#E5E7EB] rounded-tl-sm flex items-center gap-2">
                                <div className="flex space-x-1">
                                    <div className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.3s]"></div>
                                    <div className="h-2 w-2 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.15s]"></div>
                                    <div className="h-2 w-2 animate-bounce rounded-full bg-blue-500"></div>
                                </div>
                                <span className="text-xs text-[#8A99AF]">Thinking...</span>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Footer */}
                <div className="border-t border-[#2C3B52] bg-[#161F2A] p-4">
                    <div className="flex gap-3">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Ask about nutrition, growth, or health..."
                            disabled={isLoading}
                            className="flex-1 rounded-lg border border-[#2C3B52] bg-[#1A222C] px-4 py-3 text-sm text-white outline-none placeholder:text-[#8A99AF] focus:border-blue-500 disabled:opacity-50"
                        />
                        <button
                            onClick={handleSendMessage}
                            disabled={isLoading || !input.trim()}
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-600/30"
                        >
                            {isLoading ? (
                                <BsStopCircle size={20} className="animate-pulse" />
                            ) : (
                                <BsSend size={18} />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WellnessAIPage;