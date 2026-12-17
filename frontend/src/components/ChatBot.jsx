import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Bot, Send } from 'lucide-react';
import { askQuestion } from '../services/api';

const ChatBot = ({ companies = [], hasData = false }) => {
  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I can answer questions about the uploaded financial reports. Select a company and year above to start.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Derive unique companies
  const uniqueCompanies = useMemo(() => {
    const comps = new Set(companies.map(c => c[0]));
    return Array.from(comps);
  }, [companies]);

  // Derive available years based on selected company
  const availableYears = useMemo(() => {
    if (!selectedCompany) return [];
    return companies
      .filter(c => c[0] === selectedCompany)
      .map(c => c[1])
      .sort((a, b) => b - a); // Descending order
  }, [companies, selectedCompany]);

  // Auto-select first company and year when data changes
  useEffect(() => {
    if (uniqueCompanies.length > 0 && !uniqueCompanies.includes(selectedCompany)) {
      setSelectedCompany(uniqueCompanies[0]);
    }
  }, [uniqueCompanies, selectedCompany]);

  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!input.trim() || !selectedCompany || !selectedYear) return;

    const userText = input.trim();
    const userMessage = { role: 'user', content: userText };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await askQuestion(userText, selectedCompany, selectedYear);
      const answer = res?.data?.response || "Sorry, I couldn't understand the response.";
      setMessages(prev => [...prev, { role: 'assistant', content: answer }]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error while processing your request. Please try again.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="relative bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl flex flex-col flex-1 h-full min-h-[400px] overflow-hidden">
      {/* Title Bar */}
      <div className="flex items-center gap-2 p-5 pb-3">
        <Bot className="w-5 h-5 text-cyan-400" />
        <h2 className="text-sm font-semibold text-white uppercase tracking-wider">AI Assistant</h2>
      </div>

      {/* Locked Overlay */}
      {!hasData && (
        <div className="absolute inset-0 z-10 bg-slate-900/80 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center gap-4">
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          >
            <Lock className="w-12 h-12 text-cyan-400/50" />
          </motion.div>
          <p className="text-slate-400 text-sm text-center px-6">
            Upload a report to unlock AI Assistant.
          </p>
        </div>
      )}

      {/* Selectors */}
      <div className="px-5 py-3 flex items-center gap-2 border-b border-white/5 bg-slate-900/20">
        <select
          value={selectedCompany}
          onChange={(e) => setSelectedCompany(e.target.value)}
          disabled={!hasData}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50 appearance-none flex-1"
        >
          <option value="" disabled>Select Company</option>
          {uniqueCompanies.map(c => (
            <option key={c} value={c} className="bg-slate-800">{c}</option>
          ))}
        </select>
        
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          disabled={!hasData || !selectedCompany}
          className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50 appearance-none w-28"
        >
          <option value="" disabled>Year</option>
          {availableYears.map(y => (
            <option key={y} value={y} className="bg-slate-800">{y}</option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`${
                  msg.role === 'user'
                    ? 'bg-cyan-500/20 text-cyan-50 rounded-2xl rounded-br-md px-4 py-2.5 text-sm max-w-[85%] ml-auto'
                    : 'bg-white/5 text-slate-200 rounded-2xl rounded-bl-md px-4 py-2.5 text-sm max-w-[85%]'
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="bg-white/5 text-slate-200 rounded-2xl rounded-bl-md px-4 py-3.5 text-sm max-w-[85%] flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 bg-cyan-400/60 rounded-full"
                    animate={{ y: [0, -5, 0] }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.15,
                      ease: "easeInOut"
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-white/10 bg-slate-900/20">
        <form onSubmit={handleSend} className="flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!hasData || isTyping}
            placeholder={hasData ? "Ask a question..." : "Waiting for data..."}
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500/50"
          />
          <button
            type="submit"
            disabled={!hasData || !input.trim() || isTyping}
            className="ml-2 p-3 rounded-xl bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatBot;
