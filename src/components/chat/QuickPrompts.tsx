import React from 'react';
import { motion } from 'framer-motion';

interface QuickPromptsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
}

export function QuickPrompts({ prompts, onSelect }: QuickPromptsProps) {
  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: 0.1 }
        }
      }}
      className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-2"
    >
      {prompts.map((prompt, i) => (
        <motion.button
          key={i}
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0 }
          }}
          onClick={() => onSelect(prompt)}
          className="shrink-0 whitespace-nowrap rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {prompt}
        </motion.button>
      ))}
    </motion.div>
  );
}
