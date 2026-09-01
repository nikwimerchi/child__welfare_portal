/* src/pages/parent/AIPages.tsx */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BsArrowLeft,
  BsStars,
  BsSend,
  BsRobot,
  BsPersonCircle,
  BsLightningCharge,
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { supabase } from '../../utils/supabaseClient';

// --- Types ---
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Quick suggestion chips
const SUGGESTIONS = [
  'What should my child eat?',
  'How to prevent malnutrition?',
  'Explain MUAC measurement',
  'When to visit the doctor?',
];

const AIPages = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const childId = location.state?.childId || null;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        "Hello! I'm your AI health assistant. Ask me anything about your child's nutrition, growth milestones, or general wellness tips.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [childName, setChildName] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const sendInProgressRef = useRef(false);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Fetch child name for personalization
  useEffect(() => {
    if (!childId) return;
    let isActive = true;

    const fetchChildName = async () => {
      const { data, error } = await supabase
        .from('children')
        .select('first_name, last_name')
        .eq('id', childId)
        .single();

      if (isActive && data && !error) {
        setChildName(`${data.first_name} ${data.last_name}`);
      }
    };

    fetchChildName();
    return () => {
      isActive = false;
    };
  }, [childId]);

  const handleSendMessage = useCallback(
    async (text?: string) => {
      const messageText = text || input;
      if (!messageText.trim() || isLoading || sendInProgressRef.current) return;

      sendInProgressRef.current = true;
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: messageText,
        timestamp: new Date(),
      };

      if (mountedRef.current) {
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
      }

      try {
        // Simulate network delay (replace with real API call when ready)
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Mock AI response – replace with Supabase Edge Function call
        const mockResponse = `Thanks for asking! Based on my knowledge, it's important to track your child's growth regularly. 
        ${
          childName
            ? `I see you're asking about ${childName}. I can analyze their data if you provide their latest measurements.`
            : 'Please select a child from the dashboard to get specific personalized advice.'
        }`;

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: mockResponse,
          timestamp: new Date(),
        };
        if (mountedRef.current) {
          setMessages(prev => [...prev, aiMessage]);
        }

        // --- Real Supabase Edge Function call (uncomment when ready) ---
        /*
        const { data, error } = await supabase.functions.invoke('ask-wellness-ai', {
          body: {
            message: userMessage.content,
            childId: childId,
          },
        });

        if (error) throw error;

        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: data?.response || "I'm sorry, I couldn't process that request right now.",
          timestamp: new Date(),
        };
        if (mountedRef.current) {
          setMessages(prev => [...prev, aiMessage]);
        }
        */
      } catch (error: any) {
        console.error('AI Error:', error);
        if (mountedRef.current) {
          toast.error('Failed to get a response from the AI.');
          setMessages(prev => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: "I'm having trouble connecting right now. Please try again in a moment.",
              timestamp: new Date(),
            },
          ]);
        }
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
        }
        sendInProgressRef.current = false;
      }
    },
    [input, isLoading, childId, childName]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="relative mx-auto flex max-w-4xl flex-col gap-6 p-4 md:p-6 h-[calc(100vh-100px)] bg-gradient-to-br from-slate-50 via-white to-blue-50/30 dark:from-boxdark dark:via-boxdark dark:to-slate-900">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl dark:bg-primary/5" />
      <div className="pointer-events-none absolute bottom-0 -left-20 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-900/10" />

      {/* Header */}
      <div className="relative z-10 flex items-center gap-4">
        <button
          onClick={() => navigate('/parent/dashboard')}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stroke bg-white/80 text-bodydark2 backdrop-blur-sm transition-all hover:bg-white hover:text-primary hover:shadow-md dark:border-strokedark dark:bg-boxdark/80 dark:text-gray-400 dark:hover:bg-boxdark"
          aria-label="Back to dashboard"
        >
          <BsArrowLeft size={18} />
        </button>

        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 animate-pulse rounded-full bg-primary/20 blur-md" />
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-500 text-white shadow-lg">
              <BsStars size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-black dark:text-white flex items-center gap-2">
              AI Wellness Assistant
              <BsLightningCharge className="text-yellow-500" size={16} />
            </h2>
            <p className="text-xs text-body dark:text-gray-400">Your personal health advisor</p>
          </div>
        </div>

        {childName && (
          <div className="ml-auto flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary backdrop-blur-sm border border-primary/20">
            <BsPersonCircle size={14} />
            {childName}
          </div>
        )}
      </div>

      {/* Chat Area */}
      <div className="relative z-10 flex flex-col flex-1 rounded-2xl border border-stroke bg-white/90 backdrop-blur-sm shadow-xl shadow-slate-200/50 dark:border-strokedark dark:bg-boxdark/90 dark:shadow-black/20 overflow-hidden">
        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-meta-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {/* Assistant Avatar */}
              {msg.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary shadow-sm">
                  <BsRobot size={16} />
                </div>
              )}

              {/* Message Bubble */}
              <div
                className={`group relative max-w-[80%] px-4 py-3 text-sm leading-relaxed shadow-sm transition-all
                  ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-br from-primary to-blue-600 text-white rounded-2xl rounded-tr-sm shadow-primary/20 hover:shadow-primary/30'
                      : 'bg-gray-100/80 dark:bg-meta-4/80 text-black dark:text-white rounded-2xl rounded-tl-sm hover:bg-gray-200/80 dark:hover:bg-meta-4'
                  }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <span
                  className={`block mt-1 text-[10px] font-medium ${
                    msg.role === 'user' ? 'text-white/70' : 'text-gray-400 dark:text-gray-500'
                  }`}
                >
                  {formatTime(msg.timestamp)}
                </span>
              </div>

              {/* User Avatar */}
              {msg.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                  <BsPersonCircle size={18} />
                </div>
              )}
            </div>
          ))}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex justify-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary">
                <BsRobot size={16} />
              </div>
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-gray-100/80 dark:bg-meta-4/80 px-4 py-3">
                <div className="flex space-x-1">
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]"></div>
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]"></div>
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary"></div>
                </div>
                <span className="text-xs text-body dark:text-gray-400">Thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length <= 1 && !isLoading && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(suggestion)}
                className="flex items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 text-xs font-medium text-bodydark2 transition-all hover:border-primary hover:text-primary hover:shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:border-primary dark:hover:text-primary"
              >
                <BsStars size={12} />
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* Input Footer */}
        <div className="border-t border-stroke bg-white/80 backdrop-blur-sm p-4 dark:border-strokedark dark:bg-boxdark/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about nutrition, growth, or health..."
              disabled={isLoading}
              aria-label="Message AI assistant"
              className="flex-1 rounded-xl border border-stroke bg-transparent px-4 py-3 text-sm text-black outline-none placeholder:text-bodydark2 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-600 text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-primary/40 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent" />
                </span>
              ) : (
                <BsSend size={18} />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AIPages;