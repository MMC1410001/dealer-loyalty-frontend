'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ChatSidebar from '@/components/chat/ChatSidebar';
import ChatMessage from '@/components/chat/ChatMessage';
import ChatInput from '@/components/chat/ChatInput';
import { useChat } from '@/hooks/useChat';
import { useSession } from '@/hooks/useSession';
import { authApi } from '@/lib/api';
import type { User } from '@/lib/types';
import { useTheme } from '@/contexts/ThemeContext';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function ChatPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [deleteSessionId, setDeleteSessionId] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    createSession,
    archiveSession,
    loadSessions,
  } = useSession(user?.id || '', user?.persona || '');

  const { messages, isLoading, sendMessage, loadMessages, clearMessages } = useChat(
    user?.id || '',
    user?.persona || '',
    currentSessionId || ''
  );

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/');
      return;
    }

    const parsedUser: User = JSON.parse(storedUser);
    // Prevent double-renders if user hasn't changed
    if (JSON.stringify(user) !== storedUser) {
      console.log('[ChatPage] Setting user:', parsedUser.id);
      setUser(parsedUser);
    }

    if (parsedUser.session_id && !currentSessionId) {
      setCurrentSessionId(parsedUser.session_id);
    }
  }, [router, user, currentSessionId, setCurrentSessionId]);

  useEffect(() => {
    if (currentSessionId) {
      clearMessages();
      loadMessages();
    }
  }, [currentSessionId, loadMessages, clearMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleNewChat = async () => {
    const newSession = await createSession();
    if (newSession) {
      clearMessages();
    }
  };

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  const handleArchiveSession = async (sessionId: string) => {
    setDeletingSessionId(sessionId);
    // Move the delay and actual call here
    setTimeout(async () => {
      await archiveSession(sessionId);
      setDeletingSessionId(null);
    }, 500);
  };

  const handleLogout = async () => {
    await authApi.logout();
    localStorage.removeItem('user');
    router.push('/');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] relative overflow-hidden">
      {/* Mobile Overlay */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <ChatSidebar
        user={user}
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSessionSelect={(id) => {
          handleSessionSelect(id);
          setIsMobileSidebarOpen(false);
        }}
        onNewChat={() => {
          handleNewChat();
          setIsMobileSidebarOpen(false);
        }}
        onArchiveSession={(id) => setDeleteSessionId(id)}
        onLogout={handleLogout}
        onSessionUpdate={loadSessions}
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={() => setIsMobileSidebarOpen(false)}
        deletingId={deletingSessionId}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-[var(--bg-primary)] min-w-0 relative h-full">
        {/* Mobile Header - Sticky */}
        {/* Mobile Header - Sticky */}
        <div className="flex-none lg:hidden sticky top-0 z-40 flex items-center justify-between p-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] shadow-sm">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="p-2 -ml-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-[var(--text-primary)]">Acme Paints</span>
          </div>
          <button
            onClick={handleNewChat}
            className="p-2 -mr-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="max-w-3xl mx-auto px-4 py-8 overflow-x-hidden">
            {messages.length === 0 ? (
              <div className="text-center py-20">
                <div className="mb-8">
                  <div className="w-16 h-16 bg-white rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-lg p-2">
                    <img src="/logo.png" alt="Acme Paints" className="w-10 h-10 object-contain" />
                  </div>
                  <h2 className="text-3xl font-semibold text-[var(--text-primary)] mb-3 tracking-tight">How can I help you today?</h2>
                  <p className="text-[var(--text-secondary)] text-base max-w-md mx-auto leading-relaxed">
                    Ask me about Acme Paints products, specifications, applications, pricing, and warranty details.
                  </p>
                </div>
                <div className="flex flex-col gap-3 max-w-2xl mx-auto">
                  <button
                    onClick={() => sendMessage("What products does Acme Paints offer?")}
                    className="group bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-xl px-5 py-4 text-left transition-all duration-200 hover:border-[var(--border-color)]"
                  >
                    <div className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--text-primary)] mb-1">Product Information</div>
                    <div className="text-xs text-[var(--text-tertiary)]">"What products does Acme Paints offer?"</div>
                  </button>
                  <button
                    onClick={() => sendMessage("Tell me about Calista Ever Clear")}
                    className="group bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] border border-[var(--border-color)] rounded-xl px-5 py-4 text-left transition-all duration-200 hover:border-[var(--border-color)]"
                  >
                    <div className="text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--text-primary)] mb-1">Product Details</div>
                    <div className="text-xs text-[var(--text-tertiary)]">"Tell me about Calista Ever Clear"</div>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message, idx) => (
                  <ChatMessage
                    key={idx}
                    message={message}
                    userInitials={(user.name || user.username).split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    onFeedbackUpdate={loadMessages}
                  />
                ))}
                {isLoading && (
                  <div className="mb-6 flex justify-start w-full">
                    <div className="flex flex-col items-start max-w-[75%] w-full">
                      <div className="flex items-center gap-2 pt-1">
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                        <span className="text-[var(--text-secondary)] text-sm ml-2">Thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>
        </div>

        <div className="flex-none">
          <ChatInput
            onSend={async (msg) => {
              await sendMessage(msg);
              // Refresh sessions to get new title/order
              loadSessions();
            }}
            disabled={isLoading}
          />
        </div>
      </div>
      <ConfirmDialog
        isOpen={deleteSessionId !== null}
        title="Delete Chat"
        message="Are you sure you want to delete this chat? This action cannot be undone."
        onConfirm={() => {
          if (deleteSessionId) {
            handleArchiveSession(deleteSessionId);
            setDeleteSessionId(null);
          }
        }}
        onCancel={() => setDeleteSessionId(null)}
      />
    </div>
  );
}
