/* src/pages/parent/AIPages.tsx */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  BsArrowLeft,
  BsStars,
  BsSend,
  BsStopCircle,
  BsRobot,
  BsPersonCircle,
  BsLightningCharge,
  BsArrowCounterclockwise,
  BsActivity,
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { format, parseISO, isValid, differenceInMonths } from 'date-fns';
import { supabase } from '../../utils/supabaseClient';

// ─── Types ───────────────────────────────────────────────
interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChildSummary {
  id: string;
  first_name: string;
  last_name: string;
  dob?: string;
  sex?: 'M' | 'F';
}

interface LatestMeasurement {
  weight: number;
  height: number;
  muac: number;
  recorded_at: string;
  status?: string;
}

// ─── Constants & Helpers ─────────────────────────────────
const FUNCTION_SLUG = 'ask-ai';

const DEFAULT_SUGGESTIONS = [
  'What should my child eat?',
  'How to prevent malnutrition?',
  'Explain MUAC measurement',
  'When to visit the doctor?',
];

const createWelcomeMessage = (
  childLabel?: string | null,
  measurement?: LatestMeasurement | null
): Message => {
  if (childLabel && measurement) {
    return {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I'm your AI health assistant. I have ${childLabel}'s latest measurements ready (Weight: ${measurement.weight} kg, Height: ${measurement.height} cm, MUAC: ${measurement.muac} cm). Ask me anything about their nutrition, growth, or wellness.`,
      timestamp: new Date(),
    };
  }
  if (childLabel) {
    return {
      id: 'welcome',
      role: 'assistant',
      content: `Hello! I'm your AI health assistant. Ask me anything about ${childLabel}'s nutrition, growth milestones, MUAC readings, or wellness tips.`,
      timestamp: new Date(),
    };
  }
  return {
    id: 'welcome',
    role: 'assistant',
    content:
      "Hello! I'm your AI health assistant. Ask me anything about your child's nutrition, growth milestones, or general wellness tips.",
    timestamp: new Date(),
  };
};

const formatAgeShort = (dobStr?: string | null): string | null => {
  if (!dobStr) return null;
  const parsed = parseISO(dobStr);
  if (!isValid(parsed)) return null;
  const months = Math.max(0, differenceInMonths(new Date(), parsed));
  if (months === 0) return '<1m';
  if (months < 24) return `${months}m`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return `${years}y${rem > 0 ? ` ${rem}m` : ''}`;
};

const formatShortDate = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? format(parsed, 'MMM d, yyyy') : dateStr;
};

// ─── Component ───────────────────────────────────────────
const AIPages = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateChildId = (location.state as { childId?: string } | null)?.childId;
  const queryChildId = searchParams.get('childId');
  const childId = stateChildId || queryChildId || null;

  const [child, setChild] = useState<ChildSummary | null>(null);
  const [latestMeasurement, setLatestMeasurement] = useState<LatestMeasurement | null>(null);
  const [messages, setMessages] = useState<Message[]>(() => [createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const sendInProgressRef = useRef(false);
  const childRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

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
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!childId) {
      setChild(null);
      setLatestMeasurement(null);
      return;
    }

    const requestId = ++childRequestIdRef.current;

    const fetchChildContext = async () => {
      try {
        const [childRes, measurementRes] = await Promise.all([
          supabase
            .from('children')
            .select('id, first_name, last_name, dob, sex')
            .eq('id', childId)
            .single(),
          supabase
            .from('measurements')
            .select('weight, height, muac, recorded_at, status')
            .eq('child_id', childId)
            .order('recorded_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        if (!mountedRef.current || requestId !== childRequestIdRef.current) return;

        const loadedChild = childRes.data && !childRes.error ? childRes.data : null;
        const loadedMeasurement =
          measurementRes.data && !measurementRes.error ? measurementRes.data : null;

        setChild(loadedChild);
        setLatestMeasurement(loadedMeasurement);

        if (loadedChild) {
          const fullName = `${loadedChild.first_name} ${loadedChild.last_name}`.trim();
          setMessages((prev) =>
            prev.length === 1 && prev[0].id === 'welcome'
              ? [createWelcomeMessage(fullName, loadedMeasurement)]
              : prev
          );
        }
      } catch (err) {
        console.error('Error loading child context for AI:', err);
      }
    };

    fetchChildContext();
  }, [childId]);

  const childFullName = child ? `${child.first_name} ${child.last_name}`.trim() : null;
  const childAgeBadge = formatAgeShort(child?.dob);

  const suggestions = childFullName
    ? [
      `Assess ${child?.first_name}'s latest growth & MUAC`,
      `Recommended meals for ${child?.first_name}'s age`,
      'How to prevent malnutrition?',
      'When should we visit a clinic?',
    ]
    : DEFAULT_SUGGESTIONS;

  const handleStopGenerating = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleResetChat = useCallback(() => {
    if (isLoading || sendInProgressRef.current) return;
    setMessages([createWelcomeMessage(childFullName, latestMeasurement)]);
    setInput('');
  }, [isLoading, childFullName, latestMeasurement]);

  const handleSendMessage = useCallback(
    async (text?: string) => {
      const trimmed = (text ?? input).trim();
      if (!trimmed || isLoading || sendInProgressRef.current) return;

      sendInProgressRef.current = true;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userMsgId = `${Date.now()}_u`;
      const assistantMsgId = `${Date.now()}_a`;

      const userMessage: Message = {
        id: userMsgId,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      const placeholderAssistant: Message = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      };

      const recentHistory = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      if (mountedRef.current) {
        setMessages((prev) => [...prev, userMessage, placeholderAssistant]);
        setInput('');
        setIsLoading(true);
      }

      try {
        const baseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
        if (!baseUrl) {
          throw new Error('VITE_SUPABASE_URL is not configured.');
        }

        const {
          data: { session },
        } = await (supabase.auth as any).getSession();

        const functionsUrl = `${baseUrl}/functions/v1/${FUNCTION_SLUG}`;
        const response = await fetch(functionsUrl, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(session?.access_token
              ? { Authorization: `Bearer ${session.access_token}` }
              : {}),
            ...(import.meta.env.VITE_SUPABASE_ANON_KEY
              ? { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY }
              : {}),
          },
          body: JSON.stringify({
            message: trimmed,
            childId,
            history: recentHistory,
          }),
        });

        if (!response.ok) {
          let errMsg = 'Failed to get a response from AI.';
          try {
            const errJson = await response.json();
            if (errJson?.error) errMsg = errJson.error;
          } catch {
            // Non-JSON error body
          }
          throw new Error(errMsg);
        }

        const contentType = response.headers.get('content-type') || '';

        if (contentType.includes('application/json')) {
          const jsonPayload = await response.json();
          const replyText =
            typeof jsonPayload?.response === 'string' && jsonPayload.response.trim()
              ? jsonPayload.response.trim()
              : "I'm sorry, I couldn't generate a response right now.";

          if (mountedRef.current) {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantMsgId ? { ...m, content: replyText } : m))
            );
          }
        } else {
          if (!response.body) {
            throw new Error('Response stream is empty.');
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let accumulated = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            if (!chunk) continue;
            accumulated += chunk;

            if (mountedRef.current) {
              const snapshotText = accumulated;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantMsgId ? { ...m, content: snapshotText } : m))
              );
            }
          }

          const finalChunk = decoder.decode();
          if (finalChunk) {
            accumulated += finalChunk;
            if (mountedRef.current) {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantMsgId ? { ...m, content: accumulated } : m))
              );
            }
          }

          if (!accumulated.trim() && mountedRef.current) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: "I'm sorry, I couldn't generate a response right now." }
                  : m
              )
            );
          }
        }
      } catch (error: any) {
        if (error?.name === 'AbortError') {
          if (mountedRef.current) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                    ...m,
                    content: m.content ? `${m.content}\n\n*(Stopped)*` : 'Response stopped.',
                  }
                  : m
              )
            );
          }
          return;
        }

        console.error('AI Request Error:', error);
        if (mountedRef.current) {
          toast.error(error?.message || 'Failed to connect to AI assistant.');
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                  ...m,
                  content:
                    m.content ||
                    "I'm having trouble connecting right now. Please try again in a moment.",
                }
                : m
            )
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        if (mountedRef.current) {
          setIsLoading(false);
        }
        sendInProgressRef.current = false;
      }
    },
    [input, isLoading, messages, childId]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const formatTime = (date: Date) => format(date, 'HH:mm');

  const lastMessage = messages[messages.length - 1];
  const showTypingDots =
    isLoading && lastMessage?.role === 'assistant' && lastMessage.content === '';

  return (
    <div className="relative mx-auto flex h-[calc(100vh-100px)] max-w-screen-2xl flex-col gap-5 overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50/30 p-4 dark:from-boxdark dark:via-boxdark dark:to-slate-900 md:p-6 2xl:p-10">
      {/* Decorative background blobs */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl dark:bg-primary/5" />
      <div className="pointer-events-none absolute bottom-0 -left-20 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl dark:bg-blue-900/10" />

      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => navigate('/parent/dashboard')}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-stroke bg-white/80 text-bodydark2 backdrop-blur-sm transition-all hover:bg-white hover:text-primary hover:shadow-md dark:border-strokedark dark:bg-boxdark/80 dark:text-gray-400 dark:hover:bg-boxdark"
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
            <h2 className="flex items-center gap-2 text-xl font-bold text-black dark:text-white">
              AI Wellness Assistant
              <BsLightningCharge className="text-yellow-500" size={16} />
            </h2>
            <p className="text-xs text-body dark:text-gray-400">Your personal health advisor</p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {childFullName && (
            <div className="flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-primary backdrop-blur-sm">
              <BsPersonCircle size={14} />
              <span>
                {childFullName}
                {childAgeBadge ? ` • ${childAgeBadge}` : ''}
              </span>
            </div>
          )}

          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              disabled={isLoading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stroke bg-white/80 px-3 py-1.5 text-xs font-medium text-gray-700 backdrop-blur-sm transition-all hover:bg-white hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-strokedark dark:bg-boxdark/80 dark:text-gray-300 dark:hover:bg-boxdark"
              title="Reset conversation"
            >
              <BsArrowCounterclockwise size={13} />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Child Measurement Context Strip */}
      {childFullName && latestMeasurement && (
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stroke bg-white/85 px-4 py-2.5 text-xs shadow-sm backdrop-blur-sm dark:border-strokedark dark:bg-boxdark/85">
          <div className="flex items-center gap-2 font-semibold text-black dark:text-white">
            <BsActivity className="text-primary" size={14} />
            <span>Latest Context ({formatShortDate(latestMeasurement.recorded_at)}):</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-body dark:text-gray-300">
            <span>
              Weight:{' '}
              <strong className="text-black dark:text-white">{latestMeasurement.weight} kg</strong>
            </span>
            <span>•</span>
            <span>
              Height:{' '}
              <strong className="text-black dark:text-white">{latestMeasurement.height} cm</strong>
            </span>
            <span>•</span>
            <span>
              MUAC:{' '}
              <strong className="text-black dark:text-white">{latestMeasurement.muac} cm</strong>
            </span>
          </div>
        </div>
      )}

      {/* Chat Area */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-stroke bg-white/90 shadow-xl shadow-slate-200/50 backdrop-blur-sm dark:border-strokedark dark:bg-boxdark/90 dark:shadow-black/20">
        {/* Messages Container */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-meta-4">
          {messages.map((msg) => {
            const isEmptyStreamingBubble =
              msg.role === 'assistant' && isLoading && msg.id === lastMessage?.id && !msg.content;

            if (isEmptyStreamingBubble) return null;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary shadow-sm">
                    <BsRobot size={16} />
                  </div>
                )}

                <div
                  className={`group relative max-w-[80%] px-4 py-3 text-sm leading-relaxed shadow-sm transition-all ${msg.role === 'user'
                      ? 'rounded-2xl rounded-tr-sm bg-gradient-to-br from-primary to-blue-600 text-white shadow-primary/20 hover:shadow-primary/30'
                      : 'rounded-2xl rounded-tl-sm bg-gray-100/80 text-black hover:bg-gray-200/80 dark:bg-meta-4/80 dark:text-white dark:hover:bg-meta-4'
                    }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <span
                    className={`mt-1 block text-[10px] font-medium ${msg.role === 'user' ? 'text-white/70' : 'text-gray-400 dark:text-gray-500'
                      }`}
                  >
                    {formatTime(msg.timestamp)}
                  </span>
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                    <BsPersonCircle size={18} />
                  </div>
                )}
              </div>
            );
          })}

          {showTypingDots && (
            <div className="flex justify-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 text-primary">
                <BsRobot size={16} />
              </div>
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-gray-100/80 px-4 py-3 dark:bg-meta-4/80">
                <div className="flex space-x-1">
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                </div>
                <span className="text-xs text-body dark:text-gray-400">Thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length <= 1 && !isLoading && (
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {suggestions.map((suggestion, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => void handleSendMessage(suggestion)}
                className="flex cursor-pointer items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 text-xs font-medium text-bodydark2 transition-all hover:border-primary hover:text-primary hover:shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-gray-400 dark:hover:border-primary dark:hover:text-primary"
              >
                <BsStars size={12} />
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* Input Footer */}
        <div className="border-t border-stroke bg-white/80 p-4 backdrop-blur-sm dark:border-strokedark dark:bg-boxdark/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                childFullName
                  ? `Ask about ${child?.first_name}'s nutrition, growth, or MUAC...`
                  : 'Ask about nutrition, growth, or health...'
              }
              disabled={isLoading}
              aria-label="Message AI assistant"
              className="flex-1 rounded-xl border border-stroke bg-transparent px-4 py-3 text-sm text-black outline-none transition-all placeholder:text-bodydark2 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50 dark:border-strokedark dark:text-white dark:placeholder:text-gray-400"
            />
            {isLoading ? (
              <button
                type="button"
                onClick={handleStopGenerating}
                aria-label="Stop generating"
                className="flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white shadow-lg shadow-red-600/25 transition-all hover:bg-red-700 active:scale-95"
              >
                <BsStopCircle size={17} />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-br from-primary to-blue-600 text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-primary/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <BsSend size={18} />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default AIPages;