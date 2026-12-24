import { useState, useCallback, useEffect } from 'react';
import { chatApi } from '@/lib/api';
import type { Session } from '@/lib/types';

export function useSession(userId: string, persona: string) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const data = await chatApi.getSessions(userId, 100);
      setSessions(data);
    } catch (err) {
      setError('Failed to load sessions');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const createSession = useCallback(async () => {
    if (!userId) return;

    try {
      const newSession = await chatApi.createSession(userId, persona);
      setSessions((prev) => [newSession, ...prev]);
      setCurrentSessionId(newSession.id);
      return newSession;
    } catch (err) {
      setError('Failed to create session');
      console.error(err);
    }
  }, [userId, persona]);

  const archiveSession = useCallback(
    async (sessionId: string) => {
      try {
        // Optimistic update
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));

        await chatApi.archiveSession(sessionId);

        if (currentSessionId === sessionId) {
          const remainingSessions = sessions.filter(s => s.id !== sessionId);
          if (remainingSessions.length > 0) {
            setCurrentSessionId(remainingSessions[0].id);
          } else {
            const newSession = await createSession();
            if (newSession) {
              setCurrentSessionId(newSession.id);
            }
          }
        }
      } catch (err) {
        setError('Failed to delete session');
        console.error(err);
        // Rollback on error
        loadSessions();
      }
    },
    [currentSessionId, sessions, createSession, loadSessions]
  );

  useEffect(() => {
    if (userId) {
      loadSessions();
    }
  }, [userId, loadSessions]);

  return {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    isLoading,
    error,
    createSession,
    archiveSession,
    loadSessions,
  };
}
