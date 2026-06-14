/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  isLoggedIn, 
  api, 
  getToken 
} from './lib/api';
import { 
  User, 
  DashboardData, 
  Transaction, 
  Category 
} from './types';
import AuthScreen from './components/AuthScreen';
import DashboardTab from './components/DashboardTab';
import ChartsTab from './components/ChartsTab';
import CoachTab from './components/CoachTab';
import StatementImportTab from './components/StatementImportTab';
import TransactionsTab from './components/TransactionsTab';
import AdminPanel from './components/AdminPanel';
import { 
  LayoutDashboard, 
  BarChart, 
  Upload, 
  Brain, 
  List, 
  Shield, 
  LogOut, 
  User as UserIcon,
  Sparkles, 
  Loader2,
  RefreshCw,
  Info
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'charts' | 'statements' | 'coach' | 'transactions' | 'admin'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [globalError, setGlobalError] = useState('');

  useEffect(() => {
    // Check initial auth
    const initAuth = async () => {
      if (isLoggedIn()) {
        try {
          const profile = await api.getProfile();
          setUser(profile.user);
        } catch (err) {
          console.warn('Initial session restore failed, directing to login Screen:', err);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();

    // Setup custom event listeners for session invalidations
    const handleAuthExpired = () => {
      setUser(null);
      setData(null);
    };

    window.addEventListener('auth-expired', handleAuthExpired);
    window.addEventListener('auth-logout', handleAuthExpired);

    return () => {
      window.removeEventListener('auth-expired', handleAuthExpired);
      window.removeEventListener('auth-logout', handleAuthExpired);
    };
  }, []);

  // Fetch metrics when authenticated user is established
  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    setRefreshing(true);
    setGlobalError('');
    try {
      const summaryStats = await api.getDashboard();
      setData(summaryStats);
      
      const txs = await api.getTransactions();
      setTransactions(txs);

      // Extract categories
      const config = await api.getAdminConfig().catch(() => ({ categories: [] }));
      setCategories(config.categories || []);
    } catch (err: any) {
      setGlobalError(err?.message || 'Connection offline or fetching stats unsuccessful.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleAuthComplete = (newUser: User) => {
    setUser(newUser);
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center text-slate-100">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-3" />
        <span className="text-xs font-mono tracking-widest text-slate-400">Loading Spending Intelligence Portal...</span>
      </div>
    );
  }

  // Redirect to Authentication if not logged in
  if (!user) {
    return <AuthScreen onAuthSuccess={handleAuthComplete} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Summary Intel', icon: LayoutDashboard },
    { id: 'charts', label: 'Insights & Visuals', icon: BarChart },
    { id: 'statements', label: 'Import Statement', icon: Upload },
    { id: 'coach', label: 'AI Coach Therapy', icon: Brain },
    { id: 'transactions', label: 'Ledger Registry', icon: List },
    ...(user.isAdmin ? [{ id: 'admin', label: 'Admin Controller', icon: Shield }] : [])
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      
      {/* GLOBAL ERROR BANNER */}
      {globalError && (
        <div className="bg-red-500 text-slate-950 px-4 py-2.5 text-center text-xs font-semibold font-sans flex items-center justify-center gap-2 tracking-wide">
          <Info className="w-4 h-4" />
          <span>{globalError}</span>
          <button onClick={loadUserData} className="underline ml-2 hover:text-slate-800 shrink-0">Click to Retry</button>
        </div>
      )}

      {/* HEADER NAVBAR */}
      <header className="bg-slate-900 border-b border-slate-800 py-3.5 px-6 shrink-0 flex items-center justify-between relative z-30">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-md font-semibold tracking-tight text-slate-100">Where Did My Money Go?</h1>
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">AI Spending Intelligence Portal</span>
          </div>
        </div>

        {/* User profile controls */}
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2.5 bg-slate-950/40 p-2 border border-slate-850 rounded-lg">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xs shrink-0">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-200">{user.username}</div>
              <div className="text-[9px] text-slate-400 font-mono select-none">{user.email}</div>
            </div>
          </div>

          <button
            onClick={loadUserData}
            disabled={refreshing}
            className="text-slate-400 hover:text-slate-200 p-2 bg-slate-950/40 border border-slate-850 hover:border-slate-800 rounded-lg transition-all cursor-pointer text-xs flex items-center gap-1 shrink-0"
            title="Refresh database state"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          <button
            onClick={handleLogout}
            className="p-2 border border-slate-800 hover:border-red-500/35 hover:text-red-400 text-slate-400 bg-slate-905 rounded-lg transition-colors cursor-pointer text-xs shrink-0"
            title="Sign out of ledger"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

      </header>

      {/* CORE TAB NAVIGATION */}
      <nav className="bg-slate-900 border-b border-slate-800 shrink-0 flex overflow-x-auto select-none no-scrollbar">
        <div className="px-6 flex gap-1">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`py-3.5 px-4 text-xs font-medium tracking-wide flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap border-b-2 ${
                  isActive 
                    ? 'border-emerald-500 text-emerald-400 font-semibold bg-emerald-500/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-850/20'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* VIEWS CONTAINER */}
      <main className="flex-1 overflow-y-auto p-6 relative max-w-7xl w-full mx-auto">
        {refreshing && !data ? (
          <div className="py-20 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-400 mb-2" />
            <span className="text-xs font-mono">Synthesizing spend patterns & calculating leak severities...</span>
          </div>
        ) : data ? (
          <div className="animate-fade-in">
            {activeTab === 'dashboard' && (
              <DashboardTab data={data} onRefresh={loadUserData} isLoading={refreshing} />
            )}
            
            {activeTab === 'charts' && (
              <ChartsTab data={data} categories={categories} />
            )}
            
            {activeTab === 'statements' && (
              <StatementImportTab onImportComplete={loadUserData} />
            )}
            
            {activeTab === 'coach' && (
              <CoachTab isLoadingSummary={refreshing} />
            )}
            
            {activeTab === 'transactions' && (
              <TransactionsTab transactions={transactions} categories={categories} onUpdate={loadUserData} />
            )}
            
            {activeTab === 'admin' && (
              <AdminPanel categories={categories} onRefresh={loadUserData} />
            )}
          </div>
        ) : (
          <div className="py-20 text-center text-slate-500">
            <Info className="w-10 h-10 mx-auto text-slate-600 mb-3" />
            <h3 className="text-sm font-semibold text-slate-400">Welcome to your Personal Spend Psychologist Portal</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto font-sans">
              We were unable to resolve database context. Go ahead and click standard "Retry Connection" to bootstrap default assets.
            </p>
            <button
              onClick={loadUserData}
              className="mt-4 px-4 py-2 bg-slate-800 text-slate-200 text-xs rounded-lg border border-slate-700 hover:bg-slate-700 hover:text-slate-100 cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        )}
      </main>

    </div>
  );
}
