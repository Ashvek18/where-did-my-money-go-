import { DashboardData, MoneyLeak, SpendingAnomaly, SavingsOpportunity, FinancialHabitStreak } from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  ShieldAlert, 
  Zap, 
  Sparkles, 
  CheckCircle2, 
  HelpCircle, 
  Calendar, 
  PiggyBank, 
  Activity, 
  Info,
  Clock,
  Check
} from 'lucide-react';
import { useState } from 'react';

interface DashboardTabProps {
  data: DashboardData;
  onRefresh: () => void;
  isLoading: boolean;
}

export default function DashboardTab({ data, onRefresh, isLoading }: DashboardTabProps) {
  const [claimedOpps, setClaimedOpps] = useState<Record<string, boolean>>({});

  const handleClaimOpp = (id: string) => {
    setClaimedOpps(prev => ({ ...prev, [id]: true }));
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
    if (score >= 70) return 'text-sky-400 border-sky-500/20 bg-sky-500/5';
    if (score >= 50) return 'text-amber-400 border-amber-500/20 bg-amber-500/5';
    return 'text-red-400 border-red-500/20 bg-red-500/5';
  };

  const getScoreDescription = (grade: string) => {
    switch (grade) {
      case 'Excellent': return 'You maintain world-class asset distribution. Compound interest is compounding heavily.';
      case 'Good': return 'Healthy habits. A few minor subscription consolidations will yield optimal ratios.';
      case 'Average': return 'Friction and comfort-expenses are draining. You run the risk of minor inflation trap.';
      default: return 'No active buffer. Your lifestyle burn rate exceeds defensive barriers.';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. KEY METRIC CARDS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Monthly Spend */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex items-start justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-widest block">Monthly Outflow</span>
            <span className="text-2xl font-semibold text-slate-100 mt-2 block">₹{data.totalExpenses.toLocaleString()}</span>
            <p className="text-[10px] text-slate-500 mt-1">Sum of all cash withdrawals and UPI debits</p>
          </div>
          <div className="w-10 h-10 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center justify-center text-red-400">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        {/* Monthly Income Baseline */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex items-start justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-widest block">Monthly Inflow</span>
            <span className="text-2xl font-semibold text-emerald-400 mt-2 block">₹{data.totalIncome.toLocaleString()}</span>
            <p className="text-[10px] text-slate-500 mt-1">Verified salary credits and custom deposits</p>
          </div>
          <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-center text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Net Savings Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex items-start justify-between">
          <div>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-widest block font-mono">Net Savings Rate</span>
            <span className={`text-2xl font-semibold mt-2 block ${data.savingsRate >= 20 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {data.savingsRate}%
            </span>
            <div className="w-full bg-slate-800 h-1 w-24 rounded-full mt-2.5 overflow-hidden">
              <div 
                className={`h-full rounded-full ${data.savingsRate >= 20 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ width: `${Math.min(100, data.savingsRate)}%` }}
              />
            </div>
          </div>
          <div className="w-10 h-10 bg-blue-500/10 border border-blue-500/20 rounded-lg flex items-center justify-center text-blue-400">
            <PiggyBank className="w-5 h-5" />
          </div>
        </div>

        {/* EOM Forecast projection */}
        <div className={`border rounded-xl p-5 hover:border-slate-700 transition-all flex items-start justify-between ${
          data.predictions.isBelowThreshold ? 'bg-red-500/5 border-red-500/20 text-red-100' : 'bg-slate-900 border-slate-800'
        }`}>
          <div>
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-widest block">Forecast EOM Balance</span>
            <span className="text-2xl font-semibold mt-2 block">
              ₹{data.predictions.endOfMonthBalance.toLocaleString()}
            </span>
            <span className={`text-[10px] mt-1 block flex items-center gap-1 ${
              data.predictions.isBelowThreshold ? 'text-red-400' : 'text-slate-400'
            }`}>
              <Clock className="w-3 h-3" /> EOM cash runway
            </span>
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
            data.predictions.isBelowThreshold 
              ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' 
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}>
            <Activity className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* FORECAST WARNING BANNER IF RISK IS DETECTED */}
      {data.predictions.isBelowThreshold && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-200 text-xs rounded-xl flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
          <p className="font-sans leading-relaxed">{data.predictions.message}</p>
        </div>
      )}

      {/* 2. HEALTH SCORE & BEHAVIORAL ANALYTICS DOUBLE COLUMN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Column A: Financial Health SCORE (Grade Meter) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide">Monthly Score Checklist</h2>
              <span className={`text-xs px-2.5 py-0.5 rounded-full border ${getScoreColor(data.healthScore.score)}`}>
                Grade: {data.healthScore.grade}
              </span>
            </div>

            {/* Radial circular-like scoring container */}
            <div className="flex items-center gap-5 justify-center py-6 border-b border-slate-800/60 mb-6">
              <div className="relative flex items-center justify-center">
                {/* SVG circular progress */}
                <svg className="w-24 h-24 transform -rotate-90">
                  <circle cx="48" cy="48" r="40" className="stroke-slate-850" strokeWidth="6" fill="transparent" />
                  <circle 
                    cx="48" 
                    cy="48" 
                    r="40" 
                    className={`${data.healthScore.score >= 70 ? 'stroke-emerald-400' : 'stroke-amber-400'}`}
                    strokeWidth="6" 
                    fill="transparent" 
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * data.healthScore.score) / 100}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-3xl font-extrabold text-slate-100 font-mono">{data.healthScore.score}</span>
                  <span className="text-[10px] text-slate-400 font-medium">/ 100</span>
                </div>
              </div>
              <div className="max-w-xs">
                <h4 className="text-xs font-semibold text-slate-200 mb-1">Financial Scorecard</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                  {getScoreDescription(data.healthScore.grade)}
                </p>
              </div>
            </div>

            {/* Score checklist explanation lists */}
            <h3 className="text-[11px] font-semibold text-slate-400 mb-2.5 uppercase tracking-wide">Analytical Checklist Breakdown</h3>
            <ul className="space-y-2">
              {data.healthScore.reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs">
                  {reason.startsWith('Excellent') || reason.startsWith('Good') || reason.startsWith('Robust') || reason.startsWith('Pristine') || reason.startsWith('Active') || reason.startsWith('Downward') || reason.startsWith('Stable') ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  <span className="text-slate-300 font-sans leading-relaxed">{reason}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-800 text-[10px] text-slate-400 flex items-center gap-1.5 bg-slate-905/30 p-2 rounded-lg">
            <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>Score integrates: Emergency funds buffer, budget overflows, SIP regularity, and monthly trend run-rate.</span>
          </div>
        </div>

        {/* Column B: Money Leak Detection Engine (Lifetime costs) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-400" /> Money Leak Detection Engine
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Recurring luxury or luxury friction bleeding channels</p>
            </div>
            <span className="text-[10px] text-red-400 font-semibold uppercase tracking-wider font-mono animate-pulse bg-red-500/5 px-2.5 py-0.5 border border-red-500/10 rounded-full">
              Leaks Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-medium">
                  <th className="py-2.5">Leaking Channel / Origin</th>
                  <th className="py-2.5 text-right">Monthly Cost</th>
                  <th className="py-2.5 text-right text-amber-400">Annual Bleed</th>
                  <th className="py-2.5 text-right text-red-400">10-Yr Compounded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {data.leaks.length > 0 ? (
                  data.leaks.map((leak) => (
                    <tr key={leak.id} className="hover:bg-slate-850/20 transition-colors">
                      <td className="py-3">
                        <div className="font-medium text-slate-200">{leak.title}</div>
                        <div className="text-[10px] text-slate-400 mt-1 max-w-sm">{leak.description}</div>
                      </td>
                      <td className="py-3 text-right font-medium text-slate-200">₹{leak.monthlyCost.toLocaleString()}</td>
                      <td className="py-3 text-right font-semibold text-amber-400">₹{leak.annualImpact.toLocaleString()}</td>
                      <td className="py-3 text-right font-extrabold text-red-400">₹{leak.lifetimeImpact.toLocaleString()}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-500">
                      No significant recurring systemic leakage detected this month!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <div className="mt-5 p-3.5 bg-slate-905 border border-slate-800 rounded-lg flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-400 leading-relaxed">
              <strong>The Compounding Friction effect</strong>: Overlapping subscriptions or small daily ₹150 late-night delivery markups feel negligible today, but represent substantial locked capital when calculated across typical 10-year compounding windows.
            </div>
          </div>
        </div>

      </div>

      {/* 3. BEHAVIORAL ANOMALIES & OPPORTUNITIES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* SECTION 3A: Spending Behavior Analytics (Late-Night, Weekend Spikes) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5 mb-4">
            <Activity className="w-4 h-4 text-purple-400" /> Spending Behavior Analytics (Psychological Patterns)
          </h2>
          <p className="text-[11px] text-slate-500 mb-4 -mt-2">Algorithmic velocity checks on lifestyle overruns</p>

          <div className="space-y-4">
            {data.anomalies.map((anom) => (
              <div key={anom.id} className="p-4 bg-slate-950/40 border border-slate-850 rounded-xl flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                  anom.severity === 'high' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                }`}>
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-semibold text-slate-100">{anom.title}</h4>
                    <span className={`text-[10px] px-2 rounded-full capitalize pb-0.5 ${
                      anom.severity === 'high' ? 'bg-red-950 text-red-400' : 'bg-slate-800 text-purple-300'
                    }`}>
                      {anom.severity} Impact
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-sans leading-relaxed">{anom.details}</p>
                </div>
              </div>
            ))}
            
            {data.anomalies.length === 0 && (
              <div className="py-8 text-center text-slate-500 text-xs">
                Analyzing transactions... No behavioral spending anomalies triggered. Outstanding discipline!
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3B: Savings Opportunity Engine (Action item optimizations) */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5 mb-4">
            <Zap className="w-4 h-4 text-emerald-400" /> Savings Opportunity Engine
          </h2>
          <p className="text-[11px] text-slate-500 mb-4 -mt-2">Micro-targets to unlock compounding investment funds</p>

          <div className="space-y-3">
            {data.opportunities.map((opp) => (
              <div key={opp.id} className="p-3.5 bg-slate-950/40 border border-slate-850 rounded-xl flex items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400 mt-0.5 shrink-0">
                    {claimedOpps[opp.id] ? <Check className="w-3 h-3" /> : <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />}
                  </div>
                  <div>
                    <h4 className={`text-xs font-semibold ${claimedOpps[opp.id] ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                      {opp.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed font-sans">{opp.action}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-[10px] text-emerald-400 font-mono font-semibold">
                      <span>Saves ₹{opp.monthlySavings.toLocaleString()}/mo</span>
                      <span className="text-slate-500">•</span>
                      <span>₹{opp.annualSavings.toLocaleString()}/yr locked</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={claimedOpps[opp.id]}
                  onClick={() => handleClaimOpp(opp.id)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold tracking-wider uppercase transition-colors shrink-0 ${
                    claimedOpps[opp.id] 
                      ? 'bg-emerald-950/10 border border-emerald-500/20 text-emerald-400' 
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                  }`}
                >
                  {claimedOpps[opp.id] ? 'Curbed' : 'Adopt target'}
                </button>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 4. FINANCIAL HABIT TRACKER (STREAKS WIDGET) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-yellow-400" /> Financial Habit Monitor & Gamification
            </h2>
            <p className="text-[11px] text-slate-500">Earn monthly streaks by maintaining essential budget boundaries</p>
          </div>
          <span className="text-xs text-yellow-400 font-mono flex items-center gap-1 bg-yellow-400/5 px-2.5 py-0.5 border border-yellow-400/25 rounded-md">
            Active Challenges: {data.streaks.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
          {data.streaks.map((streak) => (
            <div key={streak.id} className="p-4 bg-slate-950/40 border border-slate-850 rounded-xl hover:border-slate-800 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-100">{streak.name}</span>
                  <div className="text-amber-400 flex items-center gap-0.5">
                    <span className="text-xs font-bold">{streak.currentStreak}</span>
                    <span className="text-[10px] text-slate-400">🔥</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 font-sans leading-relaxed mb-3">
                  {streak.description}
                </p>
              </div>
              
              <div className="pt-2.5 border-t border-slate-850/60 flex items-center justify-between text-[10px] text-slate-500">
                <span>Personal Best: <strong>{streak.bestStreak} mo</strong></span>
                <span className="text-emerald-400 font-mono font-medium">Tracking on</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
