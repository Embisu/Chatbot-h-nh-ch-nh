'use client';

import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import Fuse from 'fuse.js';
import { ChatHeader } from './ChatHeader';
import { ChatInput } from './ChatInput';
import { MessageBubble, TypingIndicator } from './MessageBubble';
import { ChatMessage, SessionStatus } from '@/types/chat';
import { supabase } from '@/lib/supabase';
import { WelcomeHero } from './WelcomeHero';
import { faqData } from '@/lib/faq-data';

const fuse = new Fuse(faqData, {
  keys: ['question', 'category'],
  threshold: 0.45,
  includeScore: true,
});

export function ChatApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>('active');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initializeSession = async () => {
      let storedSessionId = localStorage.getItem('chat_session_id');
      
      if (!storedSessionId) {
        const newSessionId = uuidv4();
        localStorage.setItem('chat_session_id', newSessionId);
        setSessionId(newSessionId);

        const greetingMsg: ChatMessage = {
          id: uuidv4(),
          sender: 'bot',
          content: 'Xin chào! Tôi có thể giúp gì cho bạn hôm nay?',
          created_at: new Date().toISOString()
        };
        setMessages([greetingMsg]);
        
        await supabase.from('chat_sessions').insert({ id: newSessionId, status: 'active' });
        await supabase.from('messages').insert({
          id: greetingMsg.id,
          session_id: newSessionId,
          sender: 'bot',
          content: greetingMsg.content,
          created_at: greetingMsg.created_at
        });
      } else {
        setSessionId(storedSessionId);
        const { data: sessionData } = await supabase.from('chat_sessions').select('status').eq('id', storedSessionId).single();
        if (sessionData) setSessionStatus(sessionData.status as SessionStatus);

        const { data: history } = await supabase.from('messages').select('*').eq('session_id', storedSessionId).order('created_at', { ascending: true });
        if (history && history.length > 0) {
          setMessages(history as ChatMessage[]);
        }
      }
    };
    initializeSession();
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const messagesChannel = supabase
      .channel(`chat_messages_${sessionId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `session_id=eq.${sessionId}` }, (payload) => {
          const newMsg = payload.new as ChatMessage;
          if (newMsg.sender === 'admin') {
            setMessages((prev) => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]);
          }
      })
      .subscribe();

    const sessionChannel = supabase
       .channel(`chat_status_${sessionId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_sessions', filter: `id=eq.${sessionId}` }, (payload) => {
          if (payload.new.status) setSessionStatus(payload.new.status as SessionStatus);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(sessionChannel);
    };
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const triggerHandoff = async () => {
     if (!sessionId || sessionStatus === 'pending_admin_response') return;
     setIsTyping(false);
     const msgId = uuidv4();
     const content = "Rất xin lỗi, tôi chưa đủ dữ kiện để trả lời chính xác câu hỏi này.\n\nTôi đã chuyển đoạn chat của bạn đến Cán bộ hỗ trợ trực tuyến. Vui lòng giữ máy trong ít phút...";
     
     setMessages(prev => [...prev, { id: msgId, sender: 'bot', content, created_at: new Date().toISOString() }]);
     setSessionStatus('pending_admin_response');
     await supabase.from('chat_sessions').update({ status: 'pending_admin_response' }).eq('id', sessionId);
     await supabase.from('messages').insert({ id: msgId, session_id: sessionId, sender: 'bot', content, created_at: new Date().toISOString() });
  };

  const handleSendMessage = async (text: string) => {
    if (!sessionId) return;
    const userMsg: ChatMessage = { id: uuidv4(), sender: 'user', content: text, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    // Save to DB (optional but keeps history for admin)
    supabase.from('messages').insert({ ...userMsg, session_id: sessionId }).then();

    // --- 🔍 OFFLINE SEARCH ONLY ---
    const localResults = fuse.search(text);
    
    // We use a slightly stricter threshold to avoid hallucinating matches in offline mode
    // score < 0.4 usually means a decent match
    if (localResults.length > 0 && localResults[0].score && localResults[0].score < 0.45) {
      const topMatch = localResults[0].item;
      const botMsgId = uuidv4();
      
      const botMsg: ChatMessage = { 
        id: botMsgId, 
        sender: 'bot', 
        content: topMatch.answer, 
        created_at: new Date().toISOString() 
      };
      
      // Simulate "Thinking" for 600ms for natural feel
      setTimeout(async () => {
        setMessages(prev => [...prev, botMsg]);
        setIsTyping(false);
        await supabase.from('messages').insert({ ...botMsg, session_id: sessionId });
      }, 600);
    } else {
      // If NO high confidence match found, trigger Human Handoff immediately
      setTimeout(async () => {
        setIsTyping(false);
        await triggerHandoff();
      }, 500);
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden relative font-sans">
      <ChatHeader status={sessionStatus} onRequestHandoff={triggerHandoff} />
      
      <main className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin scrollbar-thumb-slate-300">
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {messages.length <= 1 && <WelcomeHero onSelectPrompt={handleSendMessage} />}
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} onQuickReply={handleSendMessage} />
          ))}
          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} className="h-4" />
        </div>
      </main>

      <ChatInput onSendMessage={handleSendMessage} disabled={isTyping} />
    </div>
  );
}
