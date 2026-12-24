import axios from 'axios';
import { User, Session, Message, QueryResponse } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.example.com";
console.log("API_URL", API_URL);

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ---------------------------------------------------------------------------
// Auth API — whitelist validation is fully handled server-side via MongoDB.
// The backend's /api/auth/request-otp checks the whitelisted_users collection
// and returns a 403 if the number is not whitelisted.
// The /api/auth/verify-otp response includes name + persona from MongoDB.
// ---------------------------------------------------------------------------

export const authApi = {
    requestOtp: async (phoneNumber: string): Promise<void> => {
        try {
            await api.post('/api/auth/request-otp', { phone_number: phoneNumber });
        } catch (error: any) {
            console.error("OTP request failed:", error);
            throw error;
        }
    },

    verifyOtp: async (phoneNumber: string, otp: string): Promise<User> => {
        try {
            const response = await api.post<{
                user_id: string;
                username: string;
                persona: string;
                name: string;
                session_id: string;
            }>('/api/auth/verify-otp', { phone_number: phoneNumber, otp });

            return {
                id: response.data.user_id,
                username: response.data.username,
                persona: response.data.persona as 'dealer' | 'internal',
                name: response.data.name || response.data.username,
                session_id: response.data.session_id,
            };
        } catch (error: any) {
            console.error("OTP verification failed:", error);
            throw error;
        }
    },

    logout: async (): Promise<void> => {
        try {
            await api.post('/api/auth/logout');
        } catch (e) {
            console.error(e);
        }
    },
};

export const chatApi = {
    getSessions: async (userId: string, limit: number): Promise<Session[]> => {
        const response = await api.get<Session[]>('/api/chat/sessions', {
            params: { user_id: userId, limit },
        });
        return response.data;
    },

    createSession: async (userId: string, persona: string): Promise<Session> => {
        const response = await api.post<Session>('/api/chat/sessions', {
            user_id: userId,
            persona,
        });
        return response.data;
    },

    archiveSession: async (sessionId: string): Promise<void> => {
        await api.delete(`/api/chat/sessions/${sessionId}`);
    },

    updateSessionTitle: async (sessionId: string, title: string): Promise<void> => {
        await api.patch(`/api/chat/sessions/${sessionId}`, { title });
    },

    getSessionMessages: async (sessionId: string): Promise<Message[]> => {
        const response = await api.get<Message[]>(`/api/chat/sessions/${sessionId}/messages`);
        return response.data;
    },

    processQuery: async (
        query: string,
        sessionId: string,
        userId: string,
        persona: string
    ): Promise<QueryResponse> => {
        const response = await api.post<QueryResponse>(
            '/api/chat/query',
            {
                query,
                session_id: sessionId,
            },
            {
                params: { user_id: userId, persona }
            }
        );
        return response.data;
    },
};

export const feedbackApi = {
    submitFeedback: async (messageId: string, rating: 'helpful' | 'not_helpful'): Promise<void> => {
        await api.post(`/api/feedback/${messageId}`, { rating });
    },
};
