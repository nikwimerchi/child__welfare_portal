import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BsSend, BsRobot, BsPerson, BsStars } from 'react-icons/bs';

const WellnessAI = () => {
    const location = useLocation();
    const passedChildId = location.state?.childId;

    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: "Hello! I'm your CFW Wellness Assistant. I've loaded your child's recent growth data. How can I help you with their nutrition or milestones today?"
        }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTo({
                top: scrollRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages, isTyping]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        // Simulate AI Thinking
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "Based on the growth trends I see in your dashboard, focusing on protein and iron-rich local foods like beans and amaranth (dodo) would be excellent. Would you like a simple 3-day meal plan based on these?"
            }]);
        }, 1500);
    };

    return (
        <div className="flex h-[calc(100vh-140px)] flex-col rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stroke px-6 py-4 dark:border-strokedark">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <BsStars size={20} className="animate-pulse" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-black dark:text-white">Wellness AI Assistant</h3>
                        <span className="flex items-center gap-1 text-[10px] text-meta-3 uppercase font-bold tracking-wider">
                            <span className="h-2 w-2 rounded-full bg-meta-3"></span> Active Support
                        </span>
                    </div>
                </div>
                {passedChildId && (
                    <div className="hidden sm:block rounded-full bg-gray-2 px-3 py-1 text-[10px] font-medium text-black dark:bg-meta-4 dark:text-white">
                        Context: Growth Data Loaded
                    </div>
                )}
            </div>

            {/* Chat Area */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 no-scrollbar"
            >
                {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[85%] md:max-w-[70%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${msg.role === 'user'
                                ? 'bg-primary text-white border-primary'
                                : 'bg-gray-2 text-black border-stroke dark:bg-meta-4 dark:text-white dark:border-strokedark'
                                }`}>
                                {msg.role === 'user' ? <BsPerson size={16} /> : <BsRobot size={16} />}
                            </div>
                            <div className={`rounded-2xl px-4 py-2.5 text-sm shadow-sm ${msg.role === 'user'
                                ? 'bg-primary text-white rounded-tr-none'
                                : 'bg-gray-2 text-black dark:bg-meta-4 dark:text-white rounded-tl-none'
                                }`}>
                                {msg.content}
                            </div>
                        </div>
                    </div>
                ))}

                {/* Typing Indicator */}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="flex items-center gap-2 rounded-full bg-gray-2 px-4 py-2 dark:bg-meta-4">
                            <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-bodydark2"></div>
                            <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-bodydark2 [animation-delay:0.2s]"></div>
                            <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-bodydark2 [animation-delay:0.4s]"></div>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="border-t border-stroke p-4 dark:border-strokedark">
                <form onSubmit={handleSend} className="relative flex items-center">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about iron-rich foods, height milestones..."
                        className="w-full rounded-full border border-stroke bg-gray-2 py-3 pl-5 pr-14 text-sm text-black outline-none focus:border-primary dark:border-strokedark dark:bg-meta-4 dark:text-white dark:focus:border-primary"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim()}
                        className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white hover:bg-opacity-90 disabled:bg-opacity-50 transition-all"
                    >
                        <BsSend size={16} />
                    </button>
                </form>
                <p className="mt-2 text-center text-[9px] text-bodydark2 uppercase tracking-tighter">
                    Information provided by AI is for educational purposes and not medical diagnosis.
                </p>
            </div>
        </div>
    );
};

export default WellnessAI;