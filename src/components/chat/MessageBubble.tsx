import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Bot, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ChatMessage } from '@/types/chat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MessageBubbleProps {
  message: ChatMessage;
  onQuickReply?: (text: string) => void;
}

export function MessageBubble({ message, onQuickReply }: MessageBubbleProps) {
  const isBot = message.sender === 'bot';
  const isAdmin = message.sender === 'admin';
  const isUser = !isBot && !isAdmin;

  const { cleanContent, relatedQs } = useMemo(() => {
    let content = message.content;
    let questions: string[] = [];

    if (content.includes('--RELATED_QUESTIONS--')) {
      const parts = content.split('--RELATED_QUESTIONS--');
      content = parts[0].trim();
      questions = parts[1].split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => line.replace(/^(\d+\.|-)\s*/, ''));
    }
    return { cleanContent: content, relatedQs: questions };
  }, [message.content]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className={cn(
        "flex w-full gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {(isBot || isAdmin) && (
        <div className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full shadow-sm mt-1 ring-1",
          isAdmin ? "bg-amber-100 text-amber-600 ring-amber-500/20" : "bg-gradient-to-br from-slate-100 to-white text-blue-600 ring-slate-200"
        )}>
           {isAdmin ? <ShieldCheck size={18} /> : <Bot size={18} />}
        </div>
      )}
      
      <div className={cn("flex flex-col max-w-[85%]", isUser ? "items-end" : "items-start")}>
        <div className={cn(
          "rounded-2xl px-5 py-3.5 shadow-md relative overflow-hidden transition-all duration-300",
          isBot || isAdmin 
            ? "glass rounded-tl-none text-slate-800" 
            : "rounded-tr-none bg-gradient-to-br from-blue-600 via-blue-600 to-blue-700 text-white shadow-xl shadow-blue-500/10 border border-blue-400/20"
        )}>
          {isBot || isAdmin ? (
             <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-white/0 pointer-events-none" />
          ) : (
             <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none" />
          )}

          <div className={cn(
            "whitespace-pre-wrap leading-relaxed text-[15px] prose prose-sm max-w-none break-words relative z-10",
            isUser ? "prose-invert font-medium" : "prose-slate" 
          )}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
               {cleanContent}
            </ReactMarkdown>
          </div>
        </div>

        {/* Copy Button & Timestamp Area */}
        <div className={cn(
            "mt-1.5 flex items-center gap-3 w-full",
            isUser ? "justify-end" : "justify-start"
        )}>
          {/* Timestamp */}
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {isAdmin && (
              <>
                <span className="h-1 w-1 rounded-full bg-slate-300 mx-0.5"></span>
                <span className="text-amber-600">Cán bộ hỗ trợ</span>
              </>
            )}
          </span>

          {/* Copy Button (Only for Bots/Admin) */}
          {(isBot || isAdmin) && (
            <button
               onClick={() => {
                 navigator.clipboard.writeText(cleanContent);
                 const btn = document.getElementById(`copy-btn-${message.id}`);
                 if (btn) {
                   btn.innerHTML = '<span class="text-emerald-500">Đã chép! ✓</span>';
                   setTimeout(() => {
                     btn.innerHTML = 'Sao chép';
                   }, 2000);
                 }
               }}
               id={`copy-btn-${message.id}`}
               className="text-[10px] font-bold uppercase tracking-widest text-blue-500/70 hover:text-blue-600 transition-colors ml-2"
            >
               Sao chép
            </button>
          )}
        </div>


        {/* Render Related Questions Buttons */}
        {(isBot || isAdmin) && relatedQs.length > 0 && onQuickReply && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ delay: 0.5 }}
            className="mt-2.5 flex flex-col gap-2 w-full pr-10"
          >
            {relatedQs.map((q, idx) => (
               <button
                 key={idx}
                 onClick={() => onQuickReply(q)}
                 className="text-left rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-4 py-2.5 text-[13.5px] text-slate-700 hover:text-blue-700 transition-all shadow-sm flex items-center gap-2 group"
               >
                 <span className="text-blue-500 opacity-60 group-hover:opacity-100 transition-opacity">⚡</span> {q}
               </button>
            ))}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export function TypingIndicator() {
  const [status, setStatus] = React.useState('Đang tìm kiếm dữ liệu...');

  React.useEffect(() => {
    const statuses = [
      'Đang truy xuất cơ sở dữ liệu...',
      'Đang đối chiếu quy định mới nhất...',
      'Đang tổng hợp thông tin...',
      'Đang soạn câu trả lời...'
    ];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % statuses.length;
      setStatus(statuses[i]);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full gap-3 justify-start"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-white text-blue-600 ring-1 ring-slate-200 shadow-sm mt-1">
        <Bot size={18} />
      </div>
      <div className="flex flex-col gap-1.5 flex-1">
        <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-none border border-slate-200/80 bg-white/80 backdrop-blur-md px-5 py-4 shadow-sm">
          <motion.div
            className="h-2 w-2 rounded-full bg-blue-500/60"
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
          />
          <motion.div
            className="h-2 w-2 rounded-full bg-blue-500/60"
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1, ease: "easeInOut", delay: 0.2 }}
          />
          <motion.div
            className="h-2 w-2 rounded-full bg-blue-500/60"
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 1, ease: "easeInOut", delay: 0.4 }}
          />
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1 animate-pulse">
          {status}
        </span>
      </div>
    </motion.div>
  );
}
