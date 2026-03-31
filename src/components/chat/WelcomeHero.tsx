import React from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Home, Car, Flame, Info } from 'lucide-react';

const categories = [
  { 
    id: 'cccd', 
    title: 'Căn cước công dân', 
    icon: <CreditCard className="text-blue-500" size={24} />, 
    prompt: 'Mất CCCD làm sao?',
    color: 'bg-blue-50'
  },
  { 
    id: 'residence', 
    title: 'Cư trú - Hộ khẩu', 
    icon: <Home className="text-emerald-500" size={24} />, 
    prompt: 'Tạm trú là gì?',
    color: 'bg-emerald-50'
  },
  { 
    id: 'traffic', 
    title: 'Giao thông & Vi phạm', 
    icon: <Car className="text-amber-500" size={24} />, 
    prompt: 'Uống rượu lái xe bị phạt bao nhiêu?',
    color: 'bg-amber-50'
  },
  { 
    id: 'pccc', 
    title: 'Phòng cháy chữa cháy', 
    icon: <Flame className="text-red-500" size={24} />, 
    prompt: 'Số điện thoại chữa cháy là gì?',
    color: 'bg-red-50'
  }
];

interface WelcomeHeroProps {
  onSelectPrompt: (prompt: string) => void;
}

export function WelcomeHero({ onSelectPrompt }: WelcomeHeroProps) {
  return (
    <div className="py-10 px-4 flex flex-col items-center text-center">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-8"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-wider mb-4">
          <Info size={14} /> Trợ lý số thông minh
        </div>
        <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight leading-tight">
          Xin chào! Tôi có thể giúp gì <br /> cho bạn hôm nay?
        </h2>
        <p className="text-slate-500 max-w-lg mx-auto text-[15px] leading-relaxed">
          Tra cứu nhanh các thông tin về định danh, cư trú, giao thông và PCCC theo quy định pháp luật mới nhất.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
        {categories.map((cat, idx) => (
          <motion.button
            key={cat.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 * idx, duration: 0.5, ease: "easeOut" }}
            whileHover={{ 
              y: -5, 
              scale: 1.02,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectPrompt(cat.prompt)}
            className="flex items-center gap-4 p-5 rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm hover:border-blue-300 transition-colors text-left group"
          >
            <div className={`h-12 w-12 shrink-0 rounded-xl ${cat.color} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
              {cat.icon}
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-[15px] group-hover:text-blue-700 transition-colors">{cat.title}</h3>
              <p className="text-[13px] text-slate-500 line-clamp-1 mt-0.5">{cat.prompt}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
