'use client';

import { useState } from 'react';
import type { Session, User } from '@/lib/types';
import { chatApi } from '@/lib/api';
import { useTheme } from '@/contexts/ThemeContext';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

interface ChatSidebarProps {
  user: User;
  sessions: Session[];
  currentSessionId: string | null;
  onSessionSelect: (sessionId: string) => void;
  onNewChat: () => void;
  onArchiveSession: (sessionId: string) => void;
  onLogout: () => void;
  onSessionUpdate?: () => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  deletingId?: string | null;
}

export default function ChatSidebar({
  user,
  sessions,
  currentSessionId,
  onSessionSelect,
  onNewChat,
  onArchiveSession,
  onLogout,
  onSessionUpdate,
  isMobileOpen,
  onMobileClose,
  deletingId,
}: ChatSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const personaDisplay = user.persona === 'internal' ? 'Internal User' : 'Dealer';
  const personaColor = user.persona === 'internal' ? 'bg-green-600' : 'bg-purple-600';



  return (
    <div className={`flex-shrink-0 bg-[var(--bg-secondary)] flex flex-col h-[100dvh] border-r border-[var(--border-color)] shadow-2xl z-50 transition-all duration-300 ease-in-out 
      ${isCollapsed ? 'w-[60px]' : 'w-[300px]'}
      ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      fixed lg:relative
      `}>
      <div className={`flex-none border-b border-[var(--border-color)] relative ${isCollapsed ? 'p-3' : 'p-5'}`}>
        {/* Mobile Close Button */}
        {isMobileOpen && (
          <button
            onClick={onMobileClose}
            className="lg:hidden absolute right-4 top-4 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        {!isCollapsed && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center p-1 shadow-sm overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Acme Paints" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="font-bold text-[var(--text-primary)] tracking-tight leading-tight">Acme Paints</h1>
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-medium">Assistant</p>
              </div>
            </div>

            <button
              onClick={onNewChat}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] rounded-xl text-sm font-medium transition-all duration-200 border border-[var(--border-color)] shadow-sm hover:shadow-md group"
            >
              <span className="text-xl leading-none font-light text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">+</span>
              <span>New Chat</span>
            </button>
          </>
        )}

        {isCollapsed && (
          <div className="flex flex-col items-center gap-4">
            <button
              onClick={onNewChat}
              className="w-10 h-10 flex items-center justify-center bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] rounded-lg text-lg font-medium transition-all duration-200 border border-[var(--border-color)] shadow-sm hover:shadow-md"
              title="New Chat"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex absolute -right-3 top-8 bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-full p-1.5 transition-all duration-200 shadow-lg z-30"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
        {isCollapsed ? (
          <button
            onClick={() => setIsCollapsed(false)}
            className="w-full flex items-center justify-center py-2.5 rounded-lg hover:bg-[var(--bg-tertiary)] transition-all duration-200"
            title="Expand to view chats"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </button>
        ) : (
          <>
            <h3 className="px-3 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-widest mb-3 pl-4">History</h3>
            {sessions.length === 0 ? (
              <p className="px-4 text-[var(--text-secondary)] text-sm italic">No recent chats</p>
            ) : (
              <div className="space-y-1">
                {!isCollapsed && sessions.map((session) => {
                  const isDeleting = deletingId === session.id;
                  return (
                    <div
                      key={session.id}
                      className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] ${currentSessionId === session.id
                        ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-color)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                        } ${isDeleting
                          ? 'opacity-0 -translate-x-full scale-95 max-h-0 py-0 mb-0 overflow-hidden pointer-events-none'
                          : 'max-h-[100px] mb-2 opacity-100 translate-x-0 scale-100'
                        }`}
                    >
                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => onSessionSelect(session.id)}
                      >
                        <div className={`text-sm font-medium truncate mb-0.5 ${currentSessionId === session.id ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                          }`}>
                          {session.title || 'Untitled Conversation'}
                        </div>
                        {/* Timestamp removed */}
                      </div>

                      <div className="flex gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onArchiveSession(session.id);
                          }}
                          className="p-1.5 hover:bg-[var(--bg-hover)] rounded-md text-[var(--text-secondary)] hover:text-red-400 transition-all duration-200"
                          title="Delete chat"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <div className={`flex-none border-t border-[var(--border-color)] bg-[var(--bg-secondary)] ${isCollapsed ? 'px-0 py-3' : 'p-4'}`}>
        {/* Theme Toggle */}
        {!isCollapsed && (
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2 mb-2 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Toggle theme"
          >
            {theme === 'dark' ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span className="text-sm">Light Mode</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
                <span className="text-sm">Dark Mode</span>
              </>
            )}
          </button>
        )}

        {isCollapsed && (
          <button
            onClick={toggleTheme}
            className="w-10 h-10 mx-auto flex items-center justify-center mb-2 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        )}

        {/* User Section */}
        <div
          className={`flex items-center transition-all duration-200 cursor-pointer hover:bg-[var(--bg-tertiary)] ${isCollapsed
            ? 'w-12 h-12 mx-auto justify-center rounded-xl'
            : 'gap-3 px-3 py-2.5 rounded-xl'
            }`}
          onClick={onLogout}
          title={isCollapsed ? 'Logout' : 'Click to logout'}
        >
          <div className={`${isCollapsed ? 'w-10 h-10 text-base' : 'w-8 h-8 text-sm'} rounded-full flex items-center justify-center font-bold text-white shadow-lg aspect-square ${personaColor}`}>
            {(user.name || user.username).charAt(0).toUpperCase()}
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)] truncate">{user.name || user.username}</div>
                {user.persona === 'internal' && (
                  <div className="text-[10px] text-[var(--text-secondary)] truncate leading-none mt-0.5">Internal access</div>
                )}
              </div>
              <div className="text-[var(--text-secondary)]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              </div>
            </>
          )}
        </div>
      </div>

    </div>
  );
}
