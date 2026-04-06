/* src/pages/parent/WellnessAI.tsx */
import React, { useState, useRef, useEffect } from 'react';
import { BsSend, BsRobot, BsPerson, BsStars } from 'react-icons/bs';

const WellnessAI = () => {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: "Hello! I'm your CFW Wellness Assistant. You can ask me about child nutrition, growth milestones, or healthy recipes. How can I help you today?" }
    ]);
    const [input, setInput] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to latest message
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        // Add User Message
        const userMsg = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');

        // Mock AI Response (Replace with your actual API call)
        setTimeout(() => {
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "That's a great question about nutrition. Generally, for a child that age, focusing on iron-rich foods like beans and fortified cereals is key. Would you like a specific meal plan?"
            }]);
        }, 1000);
    };

    return (
        <div className="flex h-[calc(100vh-180px)] flex-col rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
            {/* 1. Chat Header */}
            <div className="flex items-center justify-between border-b border-stroke px-6 py-4 dark:border-strokedark">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <BsStars size={20} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-black dark:text-white">Wellness AI</h3>
                        <span className="flex items-center gap-1 text-xs text-meta-3">
                            <span className="h-2 w-2 rounded-full bg-meta-3"></span> Online
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. Message Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 no-scrollbar"
            >
                {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[80%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${msg.role === 'user' ? 'bg-primary text-white border-primary' : 'bg-gray-2 text-black border-stroke dark:bg-meta-4 dark:text-white dark:border-strokedark'
                                }`}>
                                {msg.role === 'user' ? <BsPerson size={18} /> : <BsRobot size={18} />}
                            </div>
                            <div className={`rounded-2xl px-4 py-3 text-sm ${msg.role === 'user'
                                ? 'bg-primary text-white rounded-tr-none'
                                : 'bg-gray-2 text-black dark:bg-meta-4 dark:text-white rounded-tl-none'
                                }`}>
                                {msg.content}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* 3. Input Bar */}
            <div className="border-t border-stroke p-4 dark:border-strokedark">
                <form onSubmit={handleSend} className="relative flex items-center">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about nutrition, growth, or health..."
                        className="w-full rounded-full border border-stroke bg-gray-2 py-3 pl-5 pr-12 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:border-primary"
                    />
                    <button
                        type="submit"
                        className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white hover:bg-opacity-90"
                    >
                        <BsSend size={16} />
                    </button>
                </form>
                <p className="mt-2 text-center text-[10px] text-bodydark2 uppercase tracking-widest">
                    AI can provide general info but is not a substitute for medical advice.
                </p>
            </div>
        </div>
    );
};

export default WellnessAI;