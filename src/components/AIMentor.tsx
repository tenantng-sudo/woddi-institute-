import React, { useState } from 'react';
import { getMentorshipResponse } from '../lib/gemini';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CATEGORIES = [
  "Personal Improvement",
  "Financial Mentorship",
  "Marital Mentorship",
  "Career Mentorship",
  "Spiritual Growth"
];

export const AIMentor: React.FC = () => {
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [input, setInput] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    const aiResponse = await getMentorshipResponse(userMsg, category);
    setMessages(prev => [...prev, { role: 'ai', text: aiResponse }]);
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[500px] bg-surface border border-border rounded-2xl overflow-hidden shadow-lg">
      <div className="p-4 bg-magenta text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot size={24} />
          <div>
            <h3 className="font-display font-bold text-lg">WODDI AI Mentor</h3>
            <p className="text-xs opacity-80">Always here to guide you</p>
          </div>
        </div>
        <select 
          value={category} 
          onChange={(e) => setCategory(e.target.value)}
          className="bg-white/10 text-xs border border-white/20 rounded px-2 py-1 outline-none"
        >
          {CATEGORIES.map(c => <option key={c} value={c} className="text-black">{c}</option>)}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-bg/50">
        {messages.length === 0 && (
          <div className="text-center py-10 text-text3">
            <Sparkles className="mx-auto mb-2 text-gold" />
            <p className="text-sm">Welcome, daughter of Africa. How can I guide you today?</p>
          </div>
        )}
        <AnimatePresence>
          {messages.map((m, i) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                m.role === 'user' 
                  ? 'bg-magenta text-white rounded-tr-none' 
                  : 'bg-white border border-border text-text rounded-tl-none shadow-sm'
              }`}>
                <div className="flex items-center gap-2 mb-1 opacity-70 text-[10px] uppercase font-bold">
                  {m.role === 'user' ? <User size={10} /> : <Bot size={10} />}
                  {m.role === 'user' ? 'You' : 'AI Mentor'}
                </div>
                {m.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-border p-3 rounded-2xl rounded-tl-none animate-pulse">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-text3 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-text3 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 bg-text3 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-border bg-white flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask your mentor anything..."
          className="flex-1 bg-bg border border-border rounded-xl px-4 py-2 text-sm outline-none focus:border-magenta"
        />
        <button 
          onClick={handleSend}
          disabled={loading}
          className="bg-magenta text-white p-2 rounded-xl hover:bg-magenta-dark transition-colors disabled:opacity-50"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};
