import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Category, User } from '../types';
import { 
  Shield, 
  Settings, 
  Users, 
  Sparkles, 
  CheckCircle, 
  Loader2, 
  Cpu, 
  PenTool, 
  Tag, 
  TrendingUp,
  Plus,
  Trash
} from 'lucide-react';

interface AdminPanelProps {
  categories: Category[];
  onRefresh: () => void;
}

export default function AdminPanel({ categories, onRefresh }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [mappings, setMappings] = useState<Array<{ merchant: string; category: string }>>([]);
  
  // Mapping Create Form
  const [newMerchant, setNewMerchant] = useState('');
  const [newCategory, setNewCategory] = useState(categories[0]?.name || 'Groceries');

  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  // Category Target values map
  const [editedBudgets, setEditedBudgets] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAdminDetails();
  }, [categories]);

  const loadAdminDetails = async () => {
    setLoading(true);
    try {
      const config = await api.getAdminConfig();
      setAiPrompt(config.aiPromptTemplate);
      setMappings(config.merchantMappings);
      
      const userList = await api.getAdminUsers();
      setUsers(userList);

      // Pre-fill budgets
      const initial: Record<string, string> = {};
      categories.forEach(c => {
        initial[c.id] = c.monthlyBudget.toString();
      });
      setEditedBudgets(initial);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBudgetChange = (catId: string, val: string) => {
    setEditedBudgets(prev => ({ ...prev, [catId]: val }));
  };

  const handleAddMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMerchant.trim()) return;
    try {
      await api.matchMerchant(newMerchant, newCategory);
      setNewMerchant('');
      loadAdminDetails();
    } catch (err: any) {
      alert(err.message || 'Mapping creation failed.');
    }
  };

  const handleSaveConfiguration = async () => {
    setLoading(true);
    setSaveSuccess('');
    setSaveError('');
    try {
      // Map adjusted budgets back to standard arrays
      const catsPayload = categories.map(c => ({
        id: c.id,
        name: c.name,
        color: c.color,
        monthlyBudget: parseFloat(editedBudgets[c.id] || c.monthlyBudget.toString())
      }));

      await api.updateAdminConfig({
        aiPromptTemplate: aiPrompt,
        categories: catsPayload
      });
      
      setSaveSuccess('Administrative configuration and AI instructions successfully locked!');
      onRefresh(); // reload standard stats
    } catch (err: any) {
      setSaveError(err.message || 'Failed to adjust system settings.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && aiPrompt === '') {
    return (
      <div className="py-20 text-center text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-400 mb-2" />
        <span className="text-xs">Reconciling admin permissions & credentials...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* HEADER OVERVIEW */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center gap-3">
        <div className="w-10 h-10 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-center text-red-400 shrink-0">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-widest">Administrative Control Deck [Privileged]</h2>
          <p className="text-xs text-slate-500 mt-0.5">Edit category envelope boundaries, match merchant text rules, and adjust systemic prompt guidelines</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* COLUMN A: CATEGORIES & AI TUNERS (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* A1: Category Budgets modifier */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-2 mb-4">
              <Tag className="w-4 h-4 text-emerald-400" /> Category Target Allowances
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between border border-slate-850 p-3 rounded-lg bg-slate-950/20">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-xs text-slate-350 font-medium">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <span>₹</span>
                    <input
                      type="number"
                      value={editedBudgets[cat.id] || ''}
                      onChange={(e) => handleBudgetChange(cat.id, e.target.value)}
                      className="w-24 bg-slate-900 border border-slate-800 text-slate-100 p-1 text-center rounded outline-none focus:border-slate-700"
                    />
                    <span>/mo</span>
                  </div>
                </div>
              ))}
            </div>

          </div>

          {/* A2: AI Prompt Editor config */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-2">
              <PenTool className="w-4 h-4 text-purple-400" /> Systemic AI Coach Prompt Blueprint
            </h3>
            <p className="text-[11px] text-slate-500">
              Customize the behavior and character parameters loaded.
            </p>

            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="w-full h-44 bg-slate-950 text-slate-300 p-3 rounded-lg border border-slate-850 focus:border-slate-700 outline-none font-mono text-[11px] leading-relaxed resize-none"
              placeholder="You are an elite budget analyst..."
            />
          </div>

          {/* STATUS CONTROLS AND SAVE */}
          {saveSuccess && (
            <div className="p-3 bg-emerald-950/30 border border-emerald-500/20 text-emerald-400 text-xs rounded-lg flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> <span>{saveSuccess}</span>
            </div>
          )}

          {saveError && (
            <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-lg">
              {saveError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              onClick={handleSaveConfiguration}
              disabled={loading}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-1.5"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Adjustments</span>
            </button>
          </div>

        </div>

        {/* COLUMN B: KEYWORD MAPPINGS & USERS LIST (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* B1: Users database list */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-blue-400" /> Registered Users ({users.length})
            </h3>
            
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {users.map((usr) => (
                <div key={usr.id} className="p-2.5 bg-slate-950/40 border border-slate-850 rounded-lg flex items-center justify-between text-xs">
                  <div className="truncate pr-2">
                    <div className="font-semibold text-slate-200 truncate">{usr.username}</div>
                    <div className="text-[10px] text-slate-500 truncate">{usr.email}</div>
                  </div>
                  {usr.isAdmin ? (
                    <span className="text-[9px] bg-red-950 text-red-400 px-1.5 py-0.5 rounded border border-red-500/10 font-bold tracking-widest uppercase">
                      Admin
                    </span>
                  ) : (
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                      Sandbox
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* B2: Keyword merchant mapping catalog */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-2 mb-2">
              <Cpu className="w-4 h-4 text-yellow-400" /> Merchant Routing Rules
            </h3>

            {/* inline match mapping create */}
            <form onSubmit={handleAddMapping} className="space-y-2 border-b border-sidebar-border pb-4 mb-2">
              <div>
                <input
                  type="text"
                  required
                  placeholder="Merchant Match (e.g. Starbucks)"
                  value={newMerchant}
                  onChange={(e) => setNewMerchant(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-100 rounded p-2 text-[10px] outline-none"
                />
              </div>
              <div className="flex gap-1.5">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-850 text-slate-400 rounded p-2 text-[10px] outline-none cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded text-[11px]"
                >
                  Add Link
                </button>
              </div>
            </form>

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {mappings.map((m, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 bg-slate-950/20 rounded Border border-slate-850 text-[10px]">
                  <span className="font-mono text-slate-350 truncate pr-2 font-medium">{m.merchant}</span>
                  <span className="bg-slate-800 px-2 py-0.5 rounded text-[9px] text-slate-400 font-medium shrink-0">
                    {m.category}
                  </span>
                </div>
              ))}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
