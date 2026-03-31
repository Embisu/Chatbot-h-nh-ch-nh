import React from 'react';
import { Bot, Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SessionStatus } from '@/types/chat';

interface ChatHeaderProps {
  status: SessionStatus;
  onRequestHandoff: () => void;
}

export function ChatHeader({ status, onRequestHandoff }: ChatHeaderProps) {
  return (
    <header className="sticky top-0 z-20 glass px-6 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-blue-600 ring-1 ring-slate-100 shadow-sm">
            <Bot size={26} className="animate-in fade-in zoom-in duration-500" />
            <div className="absolute -bottom-0.5 -right-0.5">
              <span className="relative flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-green-500 border-2 border-white"></span>
              </span>
            </div>
          </div>
        </div>
        <div>
          <h1 className="text-lg font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 tracking-tight">
            Trợ lý Hành chính 4.0
          </h1>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-green-600 uppercase tracking-widest animate-pulse">Trực tuyến</span>
            <span className="text-slate-300">|</span>
            <span className="text-[11px] font-medium text-slate-500 truncate">Sẵn sàng hỗ trợ bạn ngay</span>
          </div>
        </div>
      </div>

      <button
        onClick={onRequestHandoff}
        disabled={status === 'pending_admin_response'}
        className={cn(
          "relative group flex items-center gap-2.5 rounded-2xl px-5 py-2.5 text-[13px] font-bold transition-all overflow-hidden",
          status === 'pending_admin_response'
            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200 cursor-not-allowed"
            : "bg-slate-900 text-white shadow-lg shadow-slate-950/20 hover:shadow-slate-950/30 hover:-translate-y-0.5 active:translate-y-0"
        )}
      >
        <Headphones size={17} className={cn(status === 'pending_admin_response' ? "animate-bounce" : "group-hover:rotate-12 transition-transform")} />
        <span className="hidden md:inline">
          {status === 'pending_admin_response' ? 'Đang gọi CBNV...' : 'Gặp nhân viên tư vấn'}
        </span>
      </button>
    </header>
  );
}
