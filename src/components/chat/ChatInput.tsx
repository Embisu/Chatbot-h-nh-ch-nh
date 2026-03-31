import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  disabled?: boolean;
}

import { motion } from 'framer-motion';

export function ChatInput({ onSendMessage, disabled = false }: ChatInputProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    if (text.trim() && !disabled) {
      onSendMessage(text.trim());
      setText('');
      if (textareaRef.current) {
         textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  };

  return (
    <div className="sticky bottom-0 bg-gradient-to-t from-white via-white/80 to-transparent p-4 pb-8 backdrop-blur-sm z-50">
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[28px] bg-white p-2.5 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.12)] ring-1 ring-slate-200/60 transition-all duration-300 focus-within:ring-2 focus-within:ring-blue-500/50 focus-within:shadow-[0_10px_50px_-10px_rgba(59,130,246,0.15)]">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Bạn muốn hỏi gì về thủ tục hành chính...?"
          className="scrollbar-thin scrollbar-thumb-slate-200 max-h-[160px] w-full resize-none rounded-2xl bg-transparent px-4 py-3.5 text-[15px] text-slate-700 placeholder:text-slate-400 focus:outline-none disabled:opacity-50 transition-all font-medium"
          rows={1}
        />
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 transition-all disabled:opacity-40 disabled:grayscale disabled:shadow-none"
          aria-label="Gửi tin nhắn"
        >
          <SendHorizontal size={22} className="ml-0.5" />
        </motion.button>
      </div>
    </div>
  );
}
