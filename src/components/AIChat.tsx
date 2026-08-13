import React, { useState, useRef, useEffect } from 'react';
import { useAIChat } from '../hooks/useAIChat';
import { BsSend, BsRobot, BsPerson, BsX, BsTrash, BsChevronDown } from 'react-icons/bs';
import ReactMarkdown from 'react-markdown';
import { toast } from 'react-hot-toast';

interface AIChatProps {
    childId?: string;
    childName?: string;
    isOpen?: boolean;
    onClose?: () => void;
    className?: string;
}

const AIChat: React.FC<AIChatProps> = ({
    childId,
    childName,
    isOpen = true,
    onClose,
    className = ''
}) => {
    const [input, setInput] = useState('');
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const { messages, isLoading, sendMessage, clearMessages, error } = useAIChat();

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Focus input on mount
    useEffect(() => {
        if (isOpen && !isMinimized) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen, isMinimized]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const message = input.trim();
        setInput('');
        await sendMessage(message, childId);
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleClear = () => {
        if (messages.length > 0) {
            clearMessages();
            toast.success('Chat history cleared');
        }
    };

    const handleMinimize = () => {
        setIsMinimized(!isMinimized);
    };

    if (!isOpen) return null;

    return (
        <div
            className={`fixed bottom-4 right-4 z-50 flex flex-col rounded-2xl border border-stroke bg-white shadow-2xl transition-all duration-300 dark:border-strokedark dark:bg-boxdark ${isMinimized ? 'h-[60px] w-[380px]' : 'h-[550px] w-[400px]'
                } ${className}`}
        >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stroke px-4 py-3 dark:border-strokedark">
                <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <BsRobot size={18} />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-black dark:text-white">
                            AI Assistant
                            {childName && (
                                <span className="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">
                                    - {childName}
                                </span>
                            )}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            {isLoading ? 'Thinking...' : 'Powered by OpenAI'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={handleClear}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                        title="Clear chat"
                    >
                        <BsTrash size={16} />
                    </button>
                    <button
                        onClick={handleMinimize}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                        title={isMinimized ? 'Expand' : 'Minimize'}
                    >
                        <BsChevronDown
                            size={16}
                            className={`transition-transform duration-300 ${isMinimized ? 'rotate-180' : ''}`}
                        />
                    </button>
                    <button
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
                        title="Close"
                    >
                        <BsX size={20} />
                    </button>
                </div>
            </div>

            {/* Messages - Hidden when minimized */}
            {!isMinimized && (
                <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        {messages.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                                <BsRobot className="mb-3 text-4xl text-gray-300 dark:text-gray-600" />
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Ask me anything about child health and nutrition! 😊
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                    {childId
                                        ? 'I have access to this child\'s health data'
                                        : 'I can provide general health guidance'}
                                </p>
                                <div className="mt-4 flex flex-wrap justify-center gap-2">
                                    {[
                                        'How is my child growing?',
                                        'What should my child eat?',
                                        'Growth milestones?',
                                        'Health tips?'
                                    ].map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            onClick={() => {
                                                setInput(suggestion);
                                                setTimeout(handleSend, 100);
                                            }}
                                            className="rounded-full border border-stroke px-3 py-1 text-xs text-gray-600 transition-colors hover:bg-primary/10 hover:border-primary dark:border-strokedark dark:text-gray-400 dark:hover:border-primary"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            messages.map((message, index) => (
                                <div
                                    key={index}
                                    className={`flex items-start gap-2 ${message.role === 'user' ? 'flex-row-reverse' : ''
                                        }`}
                                >
                                    <div
                                        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${message.role === 'user'
                                                ? 'bg-primary/10 text-primary'
                                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                                            }`}
                                    >
                                        {message.role === 'user' ? <BsPerson size={16} /> : <BsRobot size={16} />}
                                    </div>
                                    <div
                                        className={`max-w-[85%] rounded-xl px-4 py-2 text-sm ${message.role === 'user'
                                                ? 'bg-primary text-white'
                                                : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
                                            }`}
                                    >
                                        <ReactMarkdown
                                            components={{
                                                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                                ul: ({ children }) => <ul className="list-disc ml-4 mb-2">{children}</ul>,
                                                ol: ({ children }) => <ol className="list-decimal ml-4 mb-2">{children}</ol>,
                                                li: ({ children }) => <li className="mb-1">{children}</li>,
                                                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                                            }}
                                        >
                                            {message.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            ))
                        )}

                        {isLoading && (
                            <div className="flex items-start gap-2">
                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                                    <BsRobot size={16} className="text-gray-600 dark:text-gray-400" />
                                </div>
                                <div className="rounded-xl bg-gray-100 px-4 py-2 dark:bg-gray-800">
                                    <div className="flex gap-1">
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]"></span>
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]"></span>
                                        <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400"></span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                                ⚠️ {error}
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="border-t border-stroke p-3 dark:border-strokedark">
                        <div className="flex gap-2">
                            <input
                                ref={inputRef}
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Type your question..."
                                disabled={isLoading}
                                className="flex-1 rounded-lg border border-stroke bg-white px-3 py-2 text-sm text-black outline-none transition-colors focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white dark:placeholder-gray-400"
                            />
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() || isLoading}
                                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <BsSend size={16} />
                                Send
                            </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">
                                {childId ? '🔒 Health data access enabled' : '💬 General health advice'}
                            </p>
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">
                                {messages.length > 0 && `${messages.length} messages`}
                            </p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default AIChat;