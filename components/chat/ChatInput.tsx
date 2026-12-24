'use client';

import { useState, KeyboardEvent, useRef, useEffect } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'inherit';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${scrollHeight}px`;
    }
  }, [input]);

  const handleSend = () => {
    if (!input.trim() || disabled) return;
    onSend(input);
    setInput('');
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="bg-[var(--bg-primary)] px-2 sm:px-4 pb-4 pt-2 sm:py-6">
      <div className="max-w-3xl mx-auto">
        <div className="relative bg-[var(--bg-secondary)] rounded-[26px] border border-[var(--border-color)] focus-within:border-[var(--text-secondary)] focus-within:ring-1 focus-within:ring-[var(--text-secondary)] transition-all shadow-xl overflow-hidden">
          <div className="mr-2 py-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Message Acme Paints Assistant..."
              disabled={disabled}
              rows={1}
              className="w-full bg-transparent text-[var(--text-primary)] px-4 sm:px-5 py-3 sm:py-3 pr-10 sm:pr-12 resize-none focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-[var(--text-secondary)] text-[14px] sm:text-[15px] leading-relaxed max-h-[150px] sm:max-h-[200px] overflow-y-auto custom-scrollbar"
              style={{
                minHeight: '48px'
              }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || disabled}
            className="absolute bottom-2 sm:bottom-3 right-2 sm:right-3 bg-white hover:bg-gray-100 text-black rounded-lg p-1.5 sm:p-2 transition-all disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white shadow-sm z-10"
            title="Send message"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
          </button>
        </div>
        <p className="hidden sm:block text-xs text-[var(--text-tertiary)] mt-3 text-center">
          Press <kbd className="px-1.5 py-0.5 bg-[var(--bg-secondary)] rounded border border-[var(--border-color)] text-[var(--text-secondary)]">Enter</kbd> to send, <kbd className="px-1.5 py-0.5 bg-[var(--bg-secondary)] rounded border border-[var(--border-color)] text-[var(--text-secondary)]">Shift + Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
