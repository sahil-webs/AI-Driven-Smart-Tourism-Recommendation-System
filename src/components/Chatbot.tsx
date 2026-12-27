import React, { useState, useRef, useEffect } from 'react';
import { Maximize2, Minimize2, RotateCcw, Send, SquarePen, Volume2, VolumeX, X } from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MigoFace } from '@/components/MigoFace';
import { useSlow } from '@/hooks/use-slow';
import { OPEN_CHAT_EVENT, sendChat, toSpeech, type ChatSource } from '@/lib/chatAPI';

interface Message {
  id: string;
  role: 'user' | 'bot';
  content: string;
  sources?: ChatSource[];
  /** Shown to the user but not sent back as part of the conversation */
  local?: boolean;
}

// Every question here is covered by the backend's knowledge base
const QUESTIONS = [
  'Do I need a permit for Nathula?',
  'Best time to see snow in Sikkim?',
  'How do I reach Manali?',
  'Plan a 4-day Manali trip for 2 people under ₹25,000',
  'What should I pack?',
  'How do I avoid altitude sickness?',
  'How much does a trip cost per day?',
  'Which monasteries can I visit?',
  'When do flowers bloom in Yumthang?',
  'How long is the drive from Gangtok to Pelling?',
  'Can I bring plastic water bottles?',
  'Which festivals are there in 2027?',
];

const WELCOME: Message = {
  id: 'welcome',
  role: 'bot',
  content:
    "Hi, I'm **Migo**, your yeti guide to Sikkim and Himachal Pradesh! Ask me about places, permits, roads and seasons, or ask me to plan a trip.",
  local: true,
};

// Custom markdown components for beautiful rendering
const markdownComponents: Components = {
  h1: ({ node, ...props }) => (
    <h1 className="text-2xl font-bold mt-4 mb-2 text-emerald-900" {...props} />
  ),
  h2: ({ node, ...props }) => (
    <h2 className="text-xl font-bold mt-3 mb-2 text-emerald-800" {...props} />
  ),
  h3: ({ node, ...props }) => (
    <h3 className="text-lg font-semibold mt-2 mb-1 text-emerald-700" {...props} />
  ),
  h4: ({ node, ...props }) => (
    <h4 className="text-base font-semibold mt-2 mb-1 text-emerald-600" {...props} />
  ),
  p: ({ node, ...props }) => (
    <p className="mb-2 text-slate-700 leading-relaxed" {...props} />
  ),
  ul: ({ node, ...props }) => (
    <ul className="list-disc list-inside mb-2 ml-2 text-slate-700" {...props} />
  ),
  ol: ({ node, ...props }) => (
    <ol className="list-decimal list-inside mb-2 ml-2 text-slate-700" {...props} />
  ),
  li: ({ node, ...props }) => (
    <li className="mb-1 text-slate-700" {...props} />
  ),
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-emerald-300">
      <table className="w-full border-collapse bg-white" {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => (
    <thead className="bg-emerald-600 text-white" {...props} />
  ),
  tbody: ({ node, ...props }) => <tbody {...props} />,
  tr: ({ node, ...props }) => (
    <tr className="border-b border-emerald-300 hover:bg-emerald-50" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="px-4 py-2 text-left font-semibold border-r border-emerald-300" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="px-4 py-2 border-r border-emerald-200" {...props} />
  ),
  code: ({ node, ...props }) => (
    <code className="bg-slate-200 px-1 rounded text-sm font-mono text-slate-900" {...props} />
  ),
  blockquote: ({ node, ...props }) => (
    <blockquote className="border-l-4 border-emerald-600 pl-4 py-2 my-2 bg-emerald-50 italic text-slate-700" {...props} />
  ),
  a: ({ node, ...props }) => (
    <a className="text-emerald-600 hover:text-emerald-700 underline" target="_blank" rel="noopener noreferrer" {...props} />
  ),
};

const Sources = ({ sources }: { sources: ChatSource[] }) => {
  const links = new Map(sources.flatMap((source) => source.links).map(({ url, title }) => [url, title]));
  if (links.size === 0) return null;
  return (
    <details className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-600">
      <summary className="cursor-pointer font-semibold hover:text-emerald-700">Sources ({links.size})</summary>
      <ul className="mt-1 space-y-1">
        {[...links].map(([url, title]) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">
              {title}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
};

export const Chatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(true);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const isSlow = useSlow(isLoading);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const lastQuestionRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);

  const lastQuestionId = messages.filter((message) => message.role === 'user').pop()?.id;
  const asked = new Set(messages.map((message) => message.content));
  const nextQuestions = QUESTIONS.filter((question) => !asked.has(question)).slice(0, messages.length > 1 ? 3 : 4);

  // Show the latest question at the top, so a long answer is read from its start
  useEffect(() => {
    lastQuestionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [messages, isFullScreen]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen, isFullScreen]);

  // The greeting would cover the page's own buttons while scrolling
  useEffect(() => {
    const hide = () => window.scrollY > 200 && setShowGreeting(false);
    window.addEventListener('scroll', hide, { passive: true });
    return () => window.removeEventListener('scroll', hide);
  }, []);

  const openChat = () => {
    setIsOpen(true);
    setShowGreeting(false);
  };

  useEffect(() => {
    window.addEventListener(OPEN_CHAT_EVENT, openChat);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, openChat);
  }, []);

  const closeChat = () => {
    stopSpeaking();
    setIsOpen(false);
    setIsFullScreen(false);
  };

  const startNewChat = () => {
    stopSpeaking();
    setMessages([WELCOME]);
    setFailedQuestion(null);
    inputRef.current?.focus();
  };

  const generateId = () => `msg-${Date.now()}-${Math.random()}`;

  // Text-to-Speech function
  const speakMessage = (text: string, messageId: string) => {
    // Stop any currently playing speech
    if (synthesisRef.current) {
      window.speechSynthesis.cancel();
    }

    // Check if browser supports Web Speech API
    if (!('speechSynthesis' in window)) {
      alert('Text-to-speech is not supported in your browser');
      return;
    }

    // Create a new utterance
    const utterance = new SpeechSynthesisUtterance(toSpeech(text));
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => {
      setPlayingMessageId(messageId);
    };

    utterance.onend = () => {
      setPlayingMessageId(null);
    };

    utterance.onerror = (event) => {
      console.error('[TTS] Error:', event.error);
      setPlayingMessageId(null);
    };

    synthesisRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setPlayingMessageId(null);
  };

  const sendMessage = async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;

    const userMessage: Message = { id: generateId(), role: 'user', content };
    const conversation = [...messages.filter((message) => !message.local), userMessage];
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setFailedQuestion(null);
    setIsLoading(true);

    try {
      const { reply, sources } = await sendChat(
        conversation.map(({ role, content }) => ({ role: role === 'bot' ? 'assistant' : 'user', content })),
      );
      setMessages((prev) => [...prev, { id: generateId(), role: 'bot', content: reply, sources }]);
    } catch (err) {
      const content = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      // The failed question is marked local too, so a retry doesn't send it twice
      setMessages((prev) => [
        ...prev.map((message) => (message.id === userMessage.id ? { ...message, local: true } : message)),
        { id: generateId(), role: 'bot', content, local: true },
      ]);
      setFailedQuestion(userMessage.content);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const headerButton = 'rounded-lg p-2 transition-colors hover:bg-white/20 disabled:opacity-40';

  if (!isOpen) {
    return (
      <div className="fixed bottom-5 right-5 z-50 flex items-end gap-3 font-sans">
        {showGreeting && (
          <div className="mb-5 hidden items-center gap-1 rounded-2xl rounded-br-none bg-white py-2 pl-4 pr-2 text-sm font-medium text-slate-800 shadow-xl sm:flex">
            <button onClick={openChat}>Hi, I'm Migo! Need help with your trip?</button>
            <button
              onClick={() => setShowGreeting(false)}
              className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Hide greeting"
            >
              <X size={14} />
            </button>
          </div>
        )}
        <button
          onClick={openChat}
          className="group relative h-16 w-16 rounded-full sm:h-20 sm:w-20 bg-gradient-to-br from-emerald-400 to-teal-600 p-2 shadow-xl ring-4 ring-white/70 transition-transform duration-300 hover:scale-110 active:scale-95"
          aria-label="Open chat"
        >
          <span className="block motion-safe:animate-[migo-float_3s_ease-in-out_infinite]">
            <MigoFace className="h-full w-full transition-transform duration-300 group-hover:-rotate-12" />
          </span>
          <span className="absolute right-1 top-1 h-4 w-4 rounded-full border-2 border-white bg-lime-400" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Chat with Migo"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        if (isFullScreen) setIsFullScreen(false);
        else closeChat();
      }}
      className={`fixed z-50 flex flex-col overflow-clip bg-white font-sans shadow-2xl animate-in slide-in-from-bottom-5 ${
        isFullScreen
          ? 'inset-0'
          : 'bottom-4 right-4 h-[min(640px,calc(100dvh-2rem))] w-[26rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-3 text-white">
        <div className="flex items-center gap-3">
          <MigoFace className="h-12 w-12" />
          <div>
            <h3 className="text-lg font-bold">Migo</h3>
            <p className="text-xs text-white/90">{isLoading ? 'Looking it up...' : 'Your yeti guide to the Himalayas'}</p>
          </div>
        </div>
        <div className="flex">
          <button
            onClick={startNewChat}
            disabled={isLoading || messages.length === 1}
            className={headerButton}
            aria-label="New chat"
            title="New chat"
          >
            <SquarePen size={18} />
          </button>
          <button
            onClick={() => setIsFullScreen(!isFullScreen)}
            className={headerButton}
            aria-label={isFullScreen ? 'Exit full screen' : 'Full screen'}
            title={isFullScreen ? 'Exit full screen' : 'Full screen'}
          >
            {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button onClick={closeChat} className={headerButton} aria-label="Close chat" title="Close">
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain bg-gradient-to-b from-slate-50 to-slate-100 p-4">
        <div className={`mx-auto space-y-4 ${isFullScreen ? 'max-w-3xl' : ''}`} aria-live="polite">
          {messages.map((message) =>
            message.role === 'user' ? (
              <div
                key={message.id}
                ref={message.id === lastQuestionId ? lastQuestionRef : undefined}
                className="flex scroll-mt-4 justify-end animate-fade-in"
              >
                <div className="max-w-[85%] break-words rounded-xl rounded-br-none bg-gradient-to-br from-emerald-600 to-teal-700 px-4 py-3 text-sm text-white shadow-md">
                  {message.content}
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex items-start gap-2 animate-fade-in">
                <MigoFace className="h-8 w-8 flex-shrink-0" />
                <div className="min-w-0 max-w-[85%] break-words rounded-xl rounded-tl-none border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {message.content}
                  </ReactMarkdown>
                  {message.sources && <Sources sources={message.sources} />}
                  <button
                    onClick={() =>
                      playingMessageId === message.id ? stopSpeaking() : speakMessage(message.content, message.id)
                    }
                    className={`mt-1 flex items-center gap-1 text-xs ${
                      playingMessageId === message.id ? 'text-amber-700' : 'text-slate-500 hover:text-emerald-700'
                    }`}
                  >
                    {playingMessageId === message.id ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    {playingMessageId === message.id ? 'Stop' : 'Listen'}
                  </button>
                </div>
              </div>
            ),
          )}

          {isLoading ? (
            <div className="flex items-center gap-2">
              <MigoFace className="h-8 w-8 motion-safe:animate-bounce" />
              <p className="rounded-xl rounded-tl-none border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 motion-safe:animate-pulse">
                {isSlow ? 'Still working. If the server was asleep, this can take a minute.' : 'Migo is thinking...'}
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pl-10">
              {failedQuestion && (
                <button
                  onClick={() => sendMessage(failedQuestion)}
                  className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                >
                  <RotateCcw size={12} /> Try again
                </button>
              )}
              {!failedQuestion &&
                nextQuestions.map((question) => (
                  <button
                    key={question}
                    onClick={() => sendMessage(question)}
                    className="rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-left text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50"
                  >
                    {question}
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white p-3">
        <div className={`mx-auto flex gap-2 ${isFullScreen ? 'max-w-3xl' : ''}`}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Migo about your trip..."
            aria-label="Your question"
            maxLength={2000}
            className="min-w-0 flex-1 rounded-lg border-2 border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={isLoading || !input.trim()}
            className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-3 text-white transition-transform active:scale-95 disabled:from-slate-300 disabled:to-slate-400"
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
