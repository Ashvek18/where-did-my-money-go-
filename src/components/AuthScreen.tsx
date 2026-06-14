import React, { useState } from 'react';
import { api } from '../lib/api';
import { User } from '../types';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, Coins, Sparkles, TrendingDown } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (user: User) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgot, setIsForgot] = useState(false);
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.login('demo@spending.ai', 'password123');
      onAuthSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'Failed to trigger demo authentication.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (isForgot) {
        const res = await api.forgotPassword(email);
        setSuccessMsg(res.message);
      } else if (isLogin) {
        const res = await api.login(email, password);
        onAuthSuccess(res.user);
      } else {
        if (!username.trim()) throw new Error('Display Name is required.');
        const res = await api.register(username, email, password);
        onAuthSuccess(res.user);
      }
    } catch (err: any) {
      setError(err?.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Decorative Rings */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      
      {/* Main Container */}
      <div className="w-full max-w-md bg-slate-905 border border-slate-800 rounded-2xl shadow-2xl p-8 backdrop-blur-md relative z-10">
        
        {/* Brand Logo & Slogan */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-center mb-3">
            <Coins className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100 flex items-center gap-1.5 font-sans">
            Where Did My Money Go?
          </h1>
          <p className="text-xs text-slate-400 tracking-wide mt-1.5 text-center px-4 max-w-sm">
            AI-Powered Spending Psychology & Leak Intelligence Service
          </p>
        </div>

        {/* Demo Account Quick Access Card */}
        {/* {isLogin && !isForgot && (
          <div className="mb-6 p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl text-center">
            <h3 className="text-xs font-semibold text-emerald-400 mb-1 flex items-center justify-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> High-Context Sandbox Seeded
            </h3>
            <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
              Skip registration to play with 3 months of seeded Swiggy spikes, late-night splurges, and active subscription leaks.
            </p>
            <button
              onClick={handleDemoLogin}
              disabled={loading}
              type="button"
              className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-medium text-xs rounded-lg transition-colors cursor-pointer"
            >
              {loading ? 'Booting Model Engine...' : 'Instant Demo Login (John Doe)'}
            </button>
          </div>
        )} */}

        {/* Subtitle Form Title */}
        <h2 className="text-lg font-medium text-slate-200 mb-6">
          {isForgot ? 'Reset Ledger Session' : (isLogin ? 'Sign In to Analyze' : 'Create Financial Account')}
        </h2>

        {/* Error / Success Display */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-950/40 border border-red-500/30 text-red-300 text-xs rounded-xl flex items-start gap-2">
            <TrendingDown className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3.5 bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs rounded-xl">
            {successMsg}
          </div>
        )}

        {/* Form inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* USERNAME (Only on Register) */}
          {!isLogin && !isForgot && (
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Your Name</label>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-slate-500">
                  <UserIcon className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-slate-700 outline-none focus:ring-1 focus:ring-slate-700 text-sm placeholder-slate-600 text-slate-100"
                />
              </div>
            </div>
          )}

          {/* EMAIL */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Financial Email</label>
            <div className="relative">
              <span className="absolute left-3 top-3.5 text-slate-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                placeholder="you@spending.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-slate-700 outline-none focus:ring-1 focus:ring-slate-700 text-sm placeholder-slate-600 text-slate-100"
              />
            </div>
          </div>

          {/* PASSWORD */}
          {!isForgot && (
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-medium text-slate-400">Security Password</label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => { setIsForgot(true); setError(''); setSuccessMsg(''); }}
                    className="text-[11px] text-emerald-400 hover:underline block"
                  >
                    Forgot Credentials?
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-slate-900 border border-slate-800 rounded-xl focus:border-slate-700 outline-none focus:ring-1 focus:ring-slate-700 text-sm placeholder-slate-600 text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-sm transition-transform active:scale-[0.98] disabled:opacity-50 cursor-pointer flex justify-center items-center gap-1.5"
          >
            {loading ? 'Syncing...' : (isForgot ? 'Request Reset instructions' : (isLogin ? 'Sign In' : 'Create Profile'))}
          </button>
        </form>

        {/* Toggle between states */}
        <div className="mt-6 text-center text-xs text-slate-400">
          {isForgot ? (
            <button
              onClick={() => { setIsForgot(false); setIsLogin(true); setError(''); setSuccessMsg(''); }}
              className="text-emerald-400 hover:underline"
            >
              Back to Sign In
            </button>
          ) : isLogin ? (
            <span>
              Don't have a portfolio?{' '}
              <button
                onClick={() => { setIsLogin(false); setError(''); setSuccessMsg(''); }}
                className="text-emerald-400 hover:underline font-semibold"
              >
                Sign Up
              </button>
            </span>
          ) : (
            <span>
              Already registered?{' '}
              <button
                onClick={() => { setIsLogin(true); setError(''); setSuccessMsg(''); }}
                className="text-emerald-400 hover:underline font-semibold"
              >
                Sign In
              </button>
            </span>
          )}
        </div>

      </div>
    </div>
  );
}
