import { useState, useRef, useEffect } from 'react';
import { api } from '../lib/api';
import { Sparkles, Send, Brain, Bot, HelpCircle, Loader2, RefreshCw } from 'lucide-react';

interface CoachTabProps {
  isLoadingSummary: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export default function CoachTab({ isLoadingSummary }: CoachTabProps) {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm-initial',
      sender: 'ai',
      text: "Hello! I am your AI Financial Analyst and Spend Psychologist. \n\nTraditional trackers list numbers, but my job is to help you understand *why* you are spending and identify heavy money leaks. \n\nI have complete structural visibility into your active category budgets, weekend anomalies, subscription cascades, and late-night impulses. Go ahead and ask me anything about your current financial behavior, or choose one of our analytical templates below!",
      timestamp: new Date()
    }
  ]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const presets = [
    { label: "Why did I spend so much?", query: "Why did I spend so much this month? Can you outline my top 3 behavioral problems?" },
    { label: "How to save ₹10,000?", query: "How can I save ₹10,000 monthly? Give me a realistic step-by-step target based on my expenses." },
    { label: "Am I financially healthy?", query: "Analyze my monthly financial health score and suggest which category I should reduce first?" },
    { label: "Detect my late-night habits", query: "Do you see any emotional spending triggers (like late-night or post-salary surges) in my profile?" }
  ];

  // Auto-scroll on message additions
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMessage: ChatMessage = {
      id: `m-user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setLoading(true);

    try {
      // Map frontend messages structure to matches expected by server
      // Server expects: { role: 'user' | 'model', parts: [{ text: string }] }
      const historyPayload = messages.map(msg => ({
        role: (msg.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
        parts: [{ text: msg.text }]
      }));

      const response = await api.askCoach(textToSend, historyPayload);
      
      const coachMessage: ChatMessage = {
        id: `m-ai-${Date.now()}`,
        sender: 'ai',
        text: response.answer,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, coachMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: `m-err-${Date.now()}`,
        sender: 'ai',
        text: `Oops! It seems the communication pipeline with the model ran into dry ground: "${err?.message || 'Server Timeout'}". Ensure your secrets contain a healthy GEMINI_API_KEY.`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleResetHistory = () => {
    setMessages([
      {
        id: `m-reset-${Date.now()}`,
        sender: 'ai',
        text: "Ledger chat session refreshed. Let's tackle another financial puzzle!",
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[640px]">
      
      {/* HEADER BAR */}
      <div className="bg-slate-950/60 border-b border-slate-800 p-4 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-purple-500/15 border border-purple-500/20 rounded-lg flex items-center justify-center text-purple-400">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-200">AI Spending Analyst Coach</h3>
            <p className="text-[9px] text-slate-500">Live Gemini Spend Psychology Model Agent</p>
          </div>
        </div>
        
        <button
          onClick={handleResetHistory}
          className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors text-xs flex items-center gap-1 cursor-pointer"
          title="Reset conversation logs"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reset Log
        </button>
      </div>

      {/* MESSAGES VIEWPORT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex items-start gap-2.5 max-w-3xl ${
              msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
            }`}
          >
            {/* Avatar */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border ${
              msg.sender === 'user' 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
            }`}>
              {msg.sender === 'user' ? 'U' : <Bot className="w-3.5 h-3.5" />}
            </div>

            {/* Bubble */}
            <div>
              <div className={`p-4 rounded-xl text-xs font-sans leading-relaxed whitespace-pre-wrap select-text ${
                msg.sender === 'user' 
                  ? 'bg-emerald-600 text-slate-950 font-medium rounded-tr-none' 
                  : 'bg-slate-950/85 text-slate-200 border border-slate-850 rounded-tl-none'
              }`}>
                {msg.text}
              </div>
              <span className={`text-[9px] text-slate-500 block mt-1 px-1 ${
                msg.sender === 'user' ? 'text-right' : ''
              }`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="p-4 bg-slate-950/40 border border-slate-850 rounded-xl rounded-tl-none text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
              <span>Analyzing transaction profiles, weekend anomalies and preparing expert synthesis...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* FOOTER CONTROL PANEL */}
      <div className="bg-slate-950/60 border-t border-slate-800 p-4 shrink-0 space-y-3">
        
        {/* Presets Grid */}
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p, idx) => (
            <button
              key={idx}
              disabled={loading || isLoadingSummary}
              onClick={() => handleSend(p.query)}
              className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 py-1 px-2.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <HelpCircle className="w-3 h-3 text-purple-400" /> {p.label}
            </button>
          ))}
        </div>

        {/* Input box */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(query); }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={query}
            disabled={loading || isLoadingSummary}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything (e.g. why did swiggy increase? Can I save 5000 from grocery?)..."
            className="flex-1 bg-slate-900 border border-slate-800 text-slate-100 outline-none text-xs rounded-xl py-3 px-4 focus:border-slate-700 placeholder-slate-600 focus:ring-1 focus:ring-slate-700"
          />
          <button
            type="submit"
            disabled={loading || !query.trim() || isLoadingSummary}
            className="w-10 h-10 shrink-0 bg-emerald-500 hover:bg-emerald-400 font-semibold rounded-xl text-slate-950 flex items-center justify-center transition-all disabled:opacity-40 disabled:hover:bg-emerald-500 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
}
