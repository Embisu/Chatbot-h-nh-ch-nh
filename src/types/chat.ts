export type MessageSender = 'user' | 'bot' | 'admin';

export interface ChatMessage {
  id: string;
  sender: MessageSender;
  content: string;
  created_at: string;
  session_id?: string;
}

export type SessionStatus = 'active' | 'pending_admin_response' | 'resolved';

export interface ChatSession {
  id: string;
  status: SessionStatus;
  created_at: string;
  updated_at: string;
}
