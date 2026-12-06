import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Bot, User as UserIcon, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { Spinner } from '../ui/index.jsx';
import { ProductCard } from './index.jsx';

export const ChatPanel = ({
  onSend,
  title = 'Assistant',
  subtitle = 'Ask about products, orders, returns, and rewards.',
  placeholder = 'Type your question…',
  suggestions = [],
  replyKey = 'reply',
  greeting,
}) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (greeting) {
      setMessages([{ role: 'assistant', text: greeting, products: [] }]);
    }
  }, [greeting]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const send = async (text) => {
    const question = (text ?? input).trim();
    if (!question || loading) return;
    setInput('');
    setError(null);
    const history = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setLoading(true);
    try {
      const res = await onSend({ question, history });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res?.[replyKey] || res?.reply || res?.answer || 'Here is what I found.',
          products: res?.products || [],
          followUpQuestions: res?.followUpQuestions || [],
        },
      ]);
    } catch (err) {
      setError(err?.message || 'Could not respond right now. Please try again.');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, something went wrong. Please try again.', error: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-18rem)] min-h-[420px] max-h-[560px] flex-col overflow-hidden">
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-5 py-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Sparkles size={18} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
          <p className="truncate text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto scrollbar-thin bg-slate-50/50 px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-600 shadow-soft ring-1 ring-slate-200/70">
              <Bot size={20} />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-800">How can I help?</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Ask about products, orders, returns, payments, or loyalty rewards.
            </p>
          </div>
        ) : null}

        {messages.map((m, i) => (
          <div key={i} className={cn('flex gap-2.5', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            {m.role === 'assistant' ? (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                <Bot size={14} />
              </span>
            ) : null}
            <div className={cn('max-w-[85%] space-y-2.5 sm:max-w-[78%]', m.role === 'user' ? 'items-end' : '')}>
              <div
                className={cn(
                  'rounded-xl px-3.5 py-2.5 text-sm leading-relaxed shadow-soft',
                  m.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : m.error
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200/70'
                )}
              >
                {m.text}
              </div>
              {m.products?.length ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {m.products.slice(0, 6).map((p) => (
                    <ProductCard key={p.id || p._id} product={p} compact />
                  ))}
                </div>
              ) : null}
              {m.followUpQuestions?.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {m.followUpQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-100"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            {m.role === 'user' ? (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                <UserIcon size={14} />
              </span>
            ) : null}
          </div>
        ))}

        {loading ? (
          <div className="flex items-center gap-2.5 text-slate-400">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
              <Bot size={14} />
            </span>
            <span className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm shadow-soft ring-1 ring-slate-200/70">
              <Loader2 size={14} className="animate-spin" /> Thinking…
            </span>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3">
        {suggestions.length ? (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            className="input"
            disabled={loading}
          />
          <button type="submit" disabled={loading || !input.trim()} className="btn-primary shrink-0 px-3.5" aria-label="Send message">
            {loading ? <Spinner size={16} className="text-white" /> : <Send size={16} />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatPanel;
