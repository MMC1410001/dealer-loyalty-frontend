export interface User {
    id: string;
    username: string;
    name: string;
    persona: 'dealer' | 'internal';
    session_id: string;
}

export interface Session {
    id: string;
    title: string | null;
    started_at: string;
    updated_at: string;
    message_count?: number;
}

export interface Message {
    role: 'user' | 'assistant';
    content: string;
    message_id?: string;
    citations?: any[];
    metadata?: any;
}

export interface QueryResponse {
    response: string;
    message_id?: string;
    citations?: any[];
    metadata?: any;
}
