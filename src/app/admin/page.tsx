'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { LogOut, Inbox, CheckCircle2, ShieldAlert, BookOpen, MessageSquare, Plus, Loader2 } from 'lucide-react';
import { ChatSession, ChatMessage } from '@/types/chat';
import { cn } from '@/lib/utils';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { v4 as uuidv4 } from 'uuid';

type AdminTab = 'chats' | 'knowledge';

export default function AdminDashboard() {
  const router = useRouter();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('chats');

  // Knowledge base state
  const [urlInput, setUrlInput] = useState('');
  const [isLearning, setIsLearning] = useState(false);
  const [learnResult, setLearnResult] = useState<{message?: string, error?: string} | null>(null);

  // Auth & Session Loading
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push('/admin/login');
      } else {
        loadSessions();
        setIsLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) router.push('/admin/login');
    });

    return () => authListener.subscription.unsubscribe();
  }, [router]);

  const loadSessions = async () => {
    const { data } = await supabase.from('chat_sessions').select('*').order('updated_at', { ascending: false });
    if (data) setSessions(data as ChatSession[]);
  };

  useEffect(() => {
    if (isLoading) return;
    const sessionChannel = supabase.channel('admin_sessions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_sessions' }, () => loadSessions())
      .subscribe();
    return () => { supabase.removeChannel(sessionChannel); };
  }, [isLoading]);

  useEffect(() => {
    if (!selectedSessionId) {
      setMessages([]);
      return;
    }
    const loadMessages = async () => {
      const { data } = await supabase.from('messages').select('*').eq('session_id', selectedSessionId).order('created_at', { ascending: true });
      if (data) setMessages(data as ChatMessage[]);
    };
    loadMessages();

    const messagesChannel = supabase.channel(`admin_messages_${selectedSessionId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `session_id=eq.${selectedSessionId}` }, (payload) => {
        setMessages((prev) => prev.some(m => m.id === payload.new.id) ? prev : [...prev, payload.new as ChatMessage]);
      }).subscribe();
    return () => { supabase.removeChannel(messagesChannel); };
  }, [selectedSessionId]);

  const handleSendMessage = async (text: string) => {
    if (!selectedSessionId) return;
    const newMsg: ChatMessage = { id: uuidv4(), session_id: selectedSessionId, sender: 'admin', content: text, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, newMsg]);
    await supabase.from('messages').insert(newMsg);
    
    const session = sessions.find(s => s.id === selectedSessionId);
    if (session && session.status === 'pending_admin_response') {
      await supabase.from('chat_sessions').update({ status: 'active', updated_at: new Date().toISOString() }).eq('id', selectedSessionId);
    }
  };

  const handleResolve = async () => {
     if (!selectedSessionId) return;
     await supabase.from('chat_sessions').update({ status: 'resolved', updated_at: new Date().toISOString() }).eq('id', selectedSessionId);
     setSelectedSessionId(null);
  };

  const handleLearnUrl = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!urlInput) return;
     setIsLearning(true);
     setLearnResult(null);

     try {
       const res = await fetch('/api/learn', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ url: urlInput })
       });
       const data = await res.json();
       if (res.ok) {
          setLearnResult({ message: `Đã máy học thành công! Cắt được ${data.chunksAdded} đoạn dữ liệu.` });
          setUrlInput('');
       } else {
          setLearnResult({ error: data.error || 'Có lỗi xảy ra khi nạp URL.' });
       }
     } catch (err: any) {
       setLearnResult({ error: err.message });
     } finally {
       setIsLearning(false);
     }
  };

  if (isLoading) return <div className="flex h-[100dvh] items-center justify-center bg-slate-50"><div className="animate-pulse flex flex-col items-center"><ShieldAlert className="mb-4 text-slate-300" size={48} /><p className="text-slate-500 font-medium tracking-wide">Đang xác thực bảo mật...</p></div></div>;

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-white">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 border-r border-slate-200 bg-slate-50 flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 p-4 bg-white">
          <h2 className="font-bold text-slate-800 tracking-tight">Cổng Quản Trị</h2>
          <button onClick={() => supabase.auth.signOut()} className="text-slate-400 hover:text-red-500 transition" title="Đăng xuất">
            <LogOut size={18} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-2 bg-slate-100/50 border-b border-slate-200 gap-1">
           <button onClick={() => setActiveTab('chats')} className={cn("flex-1 py-1.5 text-sm font-medium rounded outline-none transition-all flex items-center justify-center gap-1.5", activeTab === 'chats' ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50")}>
              <MessageSquare size={14} /> Chats
           </button>
           <button onClick={() => setActiveTab('knowledge')} className={cn("flex-1 py-1.5 text-sm font-medium rounded outline-none transition-all flex items-center justify-center gap-1.5", activeTab === 'knowledge' ? "bg-white shadow-sm text-blue-600" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50")}>
              <BookOpen size={14} /> Tri Thức
           </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200">
          {activeTab === 'chats' && (
            <>
              {sessions.map(session => (
                <button
                  key={session.id}
                  onClick={() => setSelectedSessionId(session.id)}
                  className={cn(
                    "w-full flex items-start flex-col gap-1 p-3 text-left rounded-lg mb-1 transition-colors",
                    selectedSessionId === session.id ? "bg-blue-100/50 ring-1 ring-blue-200" : "hover:bg-slate-100",
                    session.status === 'pending_admin_response' && selectedSessionId !== session.id && "bg-amber-50 ring-1 ring-amber-100"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-semibold text-slate-700 truncate min-w-0 pr-2">KH: {session.id.split('-')[0]}</span>
                    <span className="shrink-0 flex pt-0.5">
                      {session.status === 'pending_admin_response' && <span className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse shadow-sm" title="Cần hỗ trợ" />}
                      {session.status === 'active' && <span className="h-2.5 w-2.5 rounded-full bg-blue-500" title="Đang hoạt động" />}
                      {session.status === 'resolved' && <span className="h-2.5 w-2.5 rounded-full bg-slate-300" title="Đã giải quyết" />}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {new Date(session.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                </button>
              ))}
              {sessions.length === 0 && (
                <div className="flex flex-col items-center justify-center p-8 text-slate-400 mt-10">
                  <Inbox size={32} className="mb-2 opacity-40" />
                  <p className="text-sm font-medium">Chưa có phiên chat nào.</p>
                </div>
              )}
            </>
          )}

          {activeTab === 'knowledge' && (
             <div className="p-2 text-slate-600">
               <h3 className="text-sm font-semibold text-slate-800 mb-2">Thông tin Database</h3>
               <p className="text-xs mb-4 leading-relaxed">Chatbot sử dụng CSDL Vector Supabase để so khớp thông minh. Nạp URL vào dưới đây, AI sẽ tự cắt và học nội dung nhé.</p>
               <hr className="border-slate-200 mb-4" />
               <p className="text-[10px] text-center text-slate-400 font-medium">VUI LÒNG DÙNG PANEL BÊN PHẢI ĐỂ NẠP DATA</p>
             </div>
          )}
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col bg-slate-100/50 relative">
         {activeTab === 'knowledge' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8">
               <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 max-w-xl w-full">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center ring-1 ring-blue-100">
                       <BookOpen size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-800 tracking-tight">Huấn luyện Chatbot</h2>
                      <p className="text-sm text-slate-500 mt-0.5">Dán đường dẫn bài viết để AI tự động thu thập và máy học.</p>
                    </div>
                  </div>

                  <form onSubmit={handleLearnUrl} className="flex flex-col gap-4">
                     <input
                       type="url"
                       required
                       placeholder="https://example.gov.vn/quy-dinh-cccd..."
                       value={urlInput}
                       onChange={e => setUrlInput(e.target.value)}
                       className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700 bg-slate-50"
                     />
                     <button
                       disabled={isLearning}
                       type="submit"
                       className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-70 shadow-sm"
                     >
                        {isLearning ? <><Loader2 size={18} className="animate-spin" /> Đang xử lý & nhúng Vector...</> : <><Plus size={18} /> Bắt đầu Máy Học</>}
                     </button>
                  </form>

                  {learnResult && (
                     <div className={cn("mt-6 p-4 rounded-xl text-sm font-medium border", learnResult.error ? "bg-red-50 text-red-700 border-red-200" : "bg-emerald-50 text-emerald-700 border-emerald-200")}>
                        {learnResult.error || learnResult.message}
                     </div>
                  )}
               </div>
            </div>
         ) : selectedSessionId ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 bg-white/90 backdrop-blur-md p-4 shadow-sm z-10 shrink-0">
                 <div>
                    <h3 className="font-bold text-slate-800">Người dùng: <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600 text-sm ml-1">{selectedSessionId.split('-')[0]}...</span></h3>
                    <p className="text-[13px] text-slate-500 mt-1 flex items-center gap-1.5">
                      Trạng thái: {' '}
                      <span className={cn(
                        "font-semibold",
                        sessions.find(s => s.id === selectedSessionId)?.status === 'pending_admin_response' ? 'text-amber-600' : 
                        sessions.find(s => s.id === selectedSessionId)?.status === 'active' ? 'text-blue-600' : 'text-slate-400'
                      )}>
                         {sessions.find(s => s.id === selectedSessionId)?.status.replace(/_/g, ' ')}
                      </span>
                    </p>
                 </div>
                 <button 
                  onClick={handleResolve}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-bold text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-green-600 focus:outline-none focus:ring-2 focus:ring-slate-200"
                 >
                   <CheckCircle2 size={16} />
                   Hoàn Tất Hỗ Trợ
                 </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5 scrollbar-thin scrollbar-thumb-slate-200">
                 {messages.map((msg, i) => (
                   <MessageBubble key={i} message={msg} />
                 ))}
                 <div className="h-4" />
              </div>
              <div className="bg-white shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.02)] z-10">
                 <ChatInput onSendMessage={handleSendMessage} disabled={false} />
              </div>
            </>
         ) : (
            <div className="flex h-full flex-col items-center justify-center text-slate-400">
               <ShieldAlert size={48} className="mb-4 opacity-20" />
               <p className="text-xl font-bold text-slate-800 tracking-tight">Admin Dashboard</p>
               <p className="text-slate-500 font-medium mt-1">Chọn một phiên chat bên trái để xem nội dung trợ giúp.</p>
            </div>
         )}
      </div>
    </div>
  );
}
