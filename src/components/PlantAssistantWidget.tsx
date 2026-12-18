import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, MessageSquare, Send, X } from 'lucide-react';
import { ChatMessage, PlantDiagnosis } from '../types/plantcare';

interface PlantAssistantWidgetProps {
  activeDiagnosis: PlantDiagnosis | null;
}

const INITIAL_EN =
  'Hello! Ask me about plant diseases, watering schedules, soil care, or safe treatments in English or Urdu.';

export const PlantAssistantWidget: React.FC<PlantAssistantWidgetProps> = ({ activeDiagnosis }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: INITIAL_EN,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isSending]);

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'ur' : 'en'));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const contextSummary = activeDiagnosis
        ? `${activeDiagnosis.plantName} (${activeDiagnosis.scientificName}) — ${activeDiagnosis.diseaseName} (${activeDiagnosis.severityLabel}, ${activeDiagnosis.confidence}%)`
        : undefined;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          language,
          activePlantContext: contextSummary,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        const errMsg =
          typeof data.error === 'string'
            ? data.error
            : data.error?.message || 'Unable to reach PlantCare Assistant.';
        throw new Error(errMsg);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error contacting PlantCare Assistant.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: message,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const hasUrduChars = (text: string) => /[\u0600-\u06FF]/.test(text);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {isOpen && (
        <div
          role="dialog"
          aria-label="PlantCare Assistant"
          className="w-80 sm:w-96 rounded-xl bg-light-surface-bright border border-light-outline-variant shadow-xl overflow-hidden flex flex-col"
        >
          <div className="px-4 py-3 bg-light-primary text-light-on-primary flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-label text-[14px] leading-5 font-semibold">
                  PlantCare Assistant
                </p>
                <p className="text-[11px] leading-[14px] opacity-90">
                  English &amp; Urdu Plant Expert
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLanguage}
                title="Switch between English and Urdu"
                className="px-2 py-1 rounded bg-light-on-primary/15 text-light-on-primary font-label text-[11px] font-medium hover:bg-light-on-primary/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                {language === 'en' ? 'EN / اردو' : 'اردو / EN'}
              </button>
              <button
                type="button"
                aria-label="Close assistant"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full hover:bg-light-on-primary/15 transition-colors cursor-pointer"
              >
                <X className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="p-4 h-64 overflow-y-auto flex flex-col gap-2.5 bg-light-surface"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const rtl = hasUrduChars(msg.text);
              return (
                <div
                  key={msg.id}
                  dir={rtl ? 'rtl' : 'ltr'}
                  className={`p-2.5 rounded-lg text-[13px] leading-[19px] max-w-[85%] whitespace-pre-line ${
                    isUser
                      ? 'bg-light-primary text-light-on-primary self-end'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant/60 text-light-on-surface self-start'
                  }`}
                >
                  {msg.text}
                </div>
              );
            })}
            {isSending && (
              <div className="p-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 text-[13px] text-light-on-surface-variant self-start inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-light-primary" aria-hidden="true" />
                <span>{language === 'ur' ? 'جواب تیار ہو رہا ہے...' : 'Thinking...'}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-2.5 border-t border-light-outline-variant/60 bg-light-surface-bright flex items-center gap-1.5"
          >
            <input
              type="text"
              dir={language === 'ur' ? 'rtl' : 'ltr'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'ur'
                  ? 'پودوں کی بیماری یا دیکھ بھال کے بارے میں پوچھیں...'
                  : 'Ask about leaf spots, watering...'
              }
              className="flex-1 rounded-md border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-[13px] text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center hover:bg-light-on-primary-container disabled:opacity-50 shrink-0 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        aria-label="Open PlantCare Assistant"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-light-primary text-light-on-primary shadow-lg hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald transition-colors duration-150 cursor-pointer"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-lime-accent" aria-hidden="true" />
        <MessageSquare className="w-5 h-5" aria-hidden="true" />
        <span className="font-label text-[14px] font-semibold hidden sm:inline whitespace-nowrap">
          PlantCare Assistant
        </span>
      </button>
    </div>
  );
};
