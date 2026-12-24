'use client';

import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import { feedbackApi } from '@/lib/api';
import type { Message } from '@/lib/types';

interface ChatMessageProps {
  message: Message;
  userInitials?: string;
  onFeedbackUpdate?: () => void;
}

/**
 * High-Resilience Markdown Preprocessor (Iteration 10 - PRECISION FIX)
 * This version fixes the over-zealous splitting of headings and 
 * miscalculated table columns for separator injection.
 */
function preprocessMarkdown(raw: string): string {
  if (!raw) return '';

  // 1. Core Cleanup & Normalization
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\\n/g, '\n').trim();

  // High-resilience disclaimer removal
  text = text.replace(/^\s*Based on available information \(confidence: \d+%\):?\s*/i, '');

  const lines = text.split('\n');
  const processed: string[] = [];

  const isTableLine = (l: string) => {
    const s = l.trim();
    if (s === '' || s === '|') return false;
    return s.startsWith('|') || (s.includes('|') && s.split('|').length >= 3);
  };
  const isTableSep = (l: string) => /^\s*\|?\s*[:\-]{3,}/.test(l.trim());
  const isHeading = (l: string) => /^\s*#{1,6}\s/.test(l);
  const isList = (l: string) => /^\s*([-*+]|\d+\.)\s/.test(l);
  const isBlank = (l: string) => l.trim() === '';

  let tableDepth = 0;
  let tableColCount = 0;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // A. SURGERY: Handle merged Paragraph/Headers BEFORE or AFTER table rows
    // AI sometimes outputs: "### Title | Col 1 | Col 2 |" or "| Col 1 | Col 2 | Summary..."
    if (isTableLine(line) && !isTableSep(line)) {
      const firstPipe = line.indexOf('|');

      // 1. Split LEADING text (e.g. "### Title | Col 1 |")
      if (firstPipe > 0) {
        const head = line.substring(0, firstPipe).trim();
        if (head.length > 2) {
          processed.push(head);
          processed.push(''); // Ensure spacing before table start
          line = line.substring(firstPipe).trim();
        }
      }

      // 2. Split TRAILING text (e.g. "| Col 1 | Col 2 | Summary...")
      const lastPipe = line.lastIndexOf('|');
      if (lastPipe > 0 && lastPipe < line.length - 1) {
        const tail = line.substring(lastPipe + 1).trim();
        if (tail.length > 10) { // Substantial trailing text
          line = line.substring(0, lastPipe + 1).trim();
          lines.splice(i + 1, 0, '', tail); // Queue for next iterations
        }
      }
    }

    const currentLineIsTable = isTableLine(line) || (tableDepth > 0 && isTableSep(line));

    if (currentLineIsTable) {
      let row = line.trim();

      // Standardize pipes: Force start/end
      if (!row.startsWith('|')) row = '| ' + row;
      if (!row.endsWith('|')) row = row + ' |';
      row = row.replace(/^\|{2,}/, '|').replace(/\|{2,}$/, '|');

      // Normalize cells: split, trim, HEAL, and join
      let parts = row.split('|').map(p => p.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);

      // HEAL 1: Convert internal header tags to bold (illegal in cells - breaks GFM)
      parts = parts.map(p => p.replace(/^\s*#{1,6}\s*(.*)/, '**$1**').trim());

      // HEAL 2: Close unclosed bold tags in cells
      parts = parts.map(p => {
        const count = (p.match(/\*\*/g) || []).length;
        return count % 2 !== 0 ? p + '**' : p;
      });

      const colCount = parts.length;

      if (tableDepth === 0) {
        // Start of table block: Ensure exactly one blank line before
        while (processed.length > 0 && isBlank(processed[processed.length - 1])) {
          processed.pop();
        }
        if (processed.length > 0) processed.push('');
        tableColCount = colCount;
        tableDepth = 1;
      } else {
        // Continuation: Remove blank lines between rows
        while (processed.length > 0 && isBlank(processed[processed.length - 1])) {
          processed.pop();
        }
        tableDepth++;

        // Col count enforcement
        if (colCount < tableColCount) {
          while (parts.length < tableColCount) parts.push(' ');
        } else if (colCount > tableColCount && tableDepth > 2) {
          parts = parts.slice(0, tableColCount);
        }
      }

      row = '| ' + parts.join(' | ') + ' |';
      processed.push(row);

      // Separator injection
      const nextRaw = i < lines.length - 1 ? lines[i + 1].trim() : '';
      if (tableDepth === 1 && !isTableSep(row) && !isTableSep(nextRaw)) {
        processed.push(`|${' --- |'.repeat(tableColCount || 2)}`);
      }
      continue;
    } else if (!isBlank(line)) {
      tableDepth = 0;
      tableColCount = 0;
    }

    // Pseudo-Heading Smoothing
    if (!isHeading(line) && !isTableLine(line) && !isList(line) && line.length > 5 && line.length < 80) {
      if (line.match(/^([A-Z][\w\s&]{2,})(:|\s+vs\.?\s+Competitors?)/i) ||
        line.match(/^(Product Overview|Comparison of|Key Differentiators)/i)) {
        line = '## ' + line.trim();
      }
    }

    // Block spacing for headers and lists
    const prevEntry = processed.length > 0 ? processed[processed.length - 1] : '';
    if ((isHeading(line) || isList(line)) && !isBlank(prevEntry)) {
      processed.push('');
    }

    processed.push(line);
  }

  return processed.join('\n').replace(/\n\n\n+/g, '\n\n').trim();
}

/* ---------- Code Block ---------- */
function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const language = /language-(\w+)/.exec(className || '')?.[1] ?? '';
  const codeText = String(children).trim();

  const copy = () => {
    navigator.clipboard.writeText(codeText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="code-block my-2 rounded-lg overflow-hidden border border-[var(--border-color)] bg-[#1e1e1e]">
      <div className="flex items-center justify-between px-3 py-1 bg-[#2d2d2d] border-b border-[var(--border-color)]">
        <span className="text-[10px] uppercase font-bold text-gray-500 font-mono">{language || 'code'}</span>
        <button onClick={copy} className="text-[10px] text-gray-400 hover:text-white uppercase">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[0.85em] leading-relaxed"><code className={className}>{children}</code></pre>
    </div>
  );
}

const markdownComponents: React.ComponentProps<typeof ReactMarkdown>['components'] = {
  p: ({ children }) => <p className="mb-1.5 last:mb-0 leading-relaxed text-[var(--text-primary)]">{children}</p>,
  h1: ({ children }) => <h1 className="text-2xl font-bold mb-2 mt-4 first:mt-0 text-[var(--text-primary)] border-b border-[var(--border-color)] pb-1">{children}</h1>,
  h2: ({ children }) => <h2 className="text-xl font-bold mb-2 mt-3 first:mt-0 text-[var(--text-primary)]">{children}</h2>,
  h3: ({ children }) => <h3 className="text-lg font-semibold mb-1 mt-2 first:mt-0 text-[var(--text-primary)]">{children}</h3>,
  ul: ({ children }) => <ul className="list-disc pl-5 mb-1.5 space-y-0.5 mt-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5 mb-1.5 space-y-0.5 mt-1">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed marker:text-[var(--text-secondary)] pl-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-bold text-[var(--text-primary)]">{children}</strong>,
  code: ({ className, children, ...props }: any) => {
    const isBlock = className?.startsWith('language-');
    if (isBlock) return <CodeBlock className={className}>{children}</CodeBlock>;
    return <code className="bg-[var(--bg-tertiary)] px-1 py-0.5 rounded text-[0.8em] font-mono border border-[var(--border-color)] text-[var(--text-primary)]" {...props}>{children}</code>;
  },
  pre: ({ children }) => <>{children}</>,
  table: ({ children }) => (
    <div className="overflow-x-auto my-3 rounded-lg border border-[var(--border-color)] shadow-sm bg-[var(--bg-secondary)]/30">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[var(--bg-secondary)]">{children}</thead>,
  tbody: ({ children }) => <tbody className="divide-y divide-[var(--border-color)] [&_tr:nth-child(even)]:bg-[var(--bg-secondary)]/20">{children}</tbody>,
  tr: ({ children }) => <tr className="transition-colors">{children}</tr>,
  th: ({ children }) => <th className="text-left font-bold text-[var(--text-primary)] px-3 py-2 text-xs uppercase border-b border-[var(--border-color)]">{children}</th>,
  td: ({ children }) => <td className="px-3 py-1.5 text-[var(--text-secondary)] align-top leading-relaxed">{children}</td>,
};

export default function ChatMessage({ message, userInitials = 'U', onFeedbackUpdate }: ChatMessageProps) {
  const [feedbackRating, setFeedbackRating] = useState<string | undefined>(message.metadata?.feedback_rating);

  useEffect(() => {
    setFeedbackRating(message.metadata?.feedback_rating);
  }, [message]);

  const handleFeedback = async (rating: 'helpful' | 'not_helpful') => {
    if (!message.message_id) return;
    try {
      await feedbackApi.submitFeedback(message.message_id, rating);
      setFeedbackRating(rating);
      onFeedbackUpdate?.();
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    }
  };

  return (
    <div className={`mb-4 sm:mb-6 flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col max-w-[85%] sm:max-w-[80%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
        <div className={`px-4 py-2.5 rounded-2xl text-[14px] sm:text-[15px] leading-relaxed break-words overflow-hidden ${message.role === 'user'
          ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-tr-none border border-[var(--border-color)]'
          : 'text-[var(--text-primary)] bg-transparent w-full'
          }`}>
          {/* Product images (from metadata.product_images) */}
          {message.role === 'assistant' &&
            Array.isArray(message.metadata?.product_images) &&
            message.metadata.product_images.length > 0 && (
              <div className="mb-3 -mx-1 flex flex-wrap gap-2">
                {message.metadata.product_images.map(
                  (img: { product_id?: string; image_url?: string }, idx: number) =>
                    img?.image_url ? (
                      <div
                        key={`${img.product_id || idx}`}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-secondary)] flex items-center justify-center"
                      >
                        <img
                          src={img.image_url}
                          alt={img.product_id || 'Product image'}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    ) : null
                )}
              </div>
            )}

          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkBreaks]}
            rehypePlugins={[rehypeRaw, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
            components={markdownComponents}
          >
            {preprocessMarkdown(message.content)}
          </ReactMarkdown>
        </div>

        {/* Citations */}
        {message.role === 'assistant' && Array.isArray(message.citations) && message.citations.length > 0 && (
          <div className="mt-3 border-t border-[var(--border-color)] pt-2 w-full">
            <p className="text-[10px] font-bold text-[var(--text-tertiary)] uppercase tracking-widest mb-1 opacity-60">Sources</p>
            <div className="flex flex-wrap gap-2">
              {message.citations.map((citation, idx) => (
                <div key={idx} className="bg-[var(--bg-secondary)] text-[var(--text-secondary)] px-2 py-1 rounded text-xs border border-[var(--border-color)]">
                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>{citation}</ReactMarkdown>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Feedback buttons */}
        {message.role === 'assistant' && message.message_id && (
          <div className="flex gap-1 mt-1 opacity-70 hover:opacity-100 transition-opacity">
            <button
              onClick={() => handleFeedback('helpful')}
              title="Helpful"
              className={`p-1.5 rounded-lg text-lg transition-all ${feedbackRating === 'helpful' ? 'bg-blue-600/20 text-blue-400 scale-110' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}
            >
              👍
            </button>
            <button
              onClick={() => handleFeedback('not_helpful')}
              title="Not Helpful"
              className={`p-1.5 rounded-lg text-lg transition-all ${feedbackRating === 'not_helpful' ? 'bg-red-900/20 text-red-400 scale-110' : 'text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'}`}
            >
              👎
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
