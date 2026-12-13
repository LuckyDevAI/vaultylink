import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Square, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';

type Message = { role: 'user' | 'assistant'; content: string };
const ENDPOINT = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/support-chat`;

export default function SupportChat() {
  const { lang } = useAppStore();
  const { t } = useTranslation(lang);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setBusy(true);
    setError('');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ lang, messages: next }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'AI_UNAVAILABLE');
      }
      if (!response.body) throw new Error('AI_UNAVAILABLE');
      setMessages([...next, { role: 'assistant', content: '' }]);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const block of events) {
          const data = block.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trim()).join('\n');
          if (!data || data === '[DONE]') continue;
          const event = JSON.parse(data);
          if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') {
            answer += event.delta;
            setMessages([...next, { role: 'assistant', content: answer }]);
          } else if (event.type === 'gateway.error' || event.type === 'error' || event.type === 'response.failed') {
            throw new Error('AI_UNAVAILABLE');
          }
        }
      }
      if (!answer) throw new Error('AI_UNAVAILABLE');
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') return;
      const code = caught instanceof Error ? caught.message : 'AI_UNAVAILABLE';
      setError(code === 'AI_CREDITS' ? t('supportCredits') : code === 'AI_BUSY' ? t('supportBusy') : t('supportError'));
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="flex min-h-[360px] flex-1 flex-col rounded-xl border border-border bg-card/60">
      <div className="max-h-[55vh] min-h-[260px] flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <p className="text-sm text-muted-foreground">{t('supportSubtitle')}</p>}
        {messages.map((message, index) => message.role === 'user' ? (
          <div key={index} className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-4 py-2 text-sm text-primary-foreground">{message.content}</div></div>
        ) : (
          <div key={index} className="flex gap-2"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-primary" /><div className="prose prose-sm prose-invert max-w-none text-sm text-foreground"><ReactMarkdown>{message.content}</ReactMarkdown></div></div>
        ))}
        {busy && <p className="font-mono text-xs text-muted-foreground">{t('supportTyping')}</p>}
        {error && <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"><p>{error}</p><p className="mt-1 text-muted-foreground">{t('supportUseTicket')}</p></div>}
        <div ref={endRef} />
      </div>
      <form onSubmit={event => { event.preventDefault(); void send(); }} className="flex items-end gap-2 border-t border-border p-3">
        <Textarea aria-label={t('supportPlaceholder')} value={input} onChange={event => setInput(event.target.value)} placeholder={t('supportPlaceholder')} rows={2} className="min-h-[44px] resize-none"
          onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} />
        {busy ? <Button type="button" size="icon" variant="outline" onClick={() => abortRef.current?.abort()} aria-label={t('supportStop')} className="size-11"><Square /></Button>
          : <Button type="submit" size="icon" disabled={!input.trim()} aria-label={t('supportSend')} className="size-11"><Send /></Button>}
      </form>
    </div>
  );
}
