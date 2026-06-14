import { DashboardData } from '../types';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';
import { Info, AlertCircle } from 'lucide-react';

interface ChartsTabProps {
  data: DashboardData;
  categories: any[];
}

export default function ChartsTab({ data, categories }: ChartsTabProps) {
  // 1. Prepare Pie chart category data (only items with spends > 0)
  const pieData = Object.entries(data.categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .filter(item => item.value > 0);

  // Colors mapping for Pie chart elements
  const categoryColorMap = categories.reduce((acc, cat) => {
    acc[cat.name] = cat.color;
    return acc;
  }, {} as Record<string, string>);

  const COLORS = ['#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#6366f1', '#06b6d4', '#ec4899', '#ef4444', '#10b981', '#f59e0b', '#84cc16'];

  // 2. Prepare Budget vs Spends contrast data
  const budgetVsSpendData = categories.map(cat => {
    const actual = data.categoryTotals[cat.name] || 0;
    const isOver = actual > cat.monthlyBudget;
    return {
      category: cat.name,
      Budget: cat.monthlyBudget,
      Actual: actual,
      overruns: isOver,
      excess: isOver ? (actual - cat.monthlyBudget) : 0
    };
  }).filter(item => item.Actual > 0 || item.Budget > 0);

  const formatCurrency = (val: number) => `₹${Math.round(val).toLocaleString()}`;

  // Custom tooltips
  const CustomTooltipPie = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      const pct = data.totalExpenses > 0 ? ((item.value / data.totalExpenses) * 100).toFixed(1) : '0';
      return (
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs leading-relaxed text-slate-200">
          <p className="font-semibold text-slate-100">{item.name}</p>
          <p className="mt-0.5 text-slate-400">Amount Spent: <strong className="text-emerald-400">₹{item.value.toLocaleString()}</strong></p>
          <p className="text-[11px] text-slate-500">Ratio of outflows: {pct}%</p>
        </div>
      );
    }
    return null;
  };

  const CustomTooltipDelta = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-xs leading-relaxed text-slate-250">
          <p className="font-semibold text-slate-100 mb-1">{item.category}</p>
          <p className="text-slate-400">Monthly Budget: <strong>₹{item.Budget.toLocaleString()}</strong></p>
          <p className="text-slate-400">Actual Outflow: <strong className={item.Actual > item.Budget ? 'text-red-400' : 'text-emerald-400'}>₹{item.Actual.toLocaleString()}</strong></p>
          {item.Actual > item.Budget ? (
            <p className="text-[10px] text-red-400 font-medium mt-1">Exceeded ceiling limit by ₹{item.excess.toLocaleString()}</p>
          ) : (
            <p className="text-[10px] text-emerald-400 font-medium mt-1">Remaining Budget: ₹{(item.Budget - item.Actual).toLocaleString()}</p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      
      {/* DOUBLE GRAPHS ROW: CATEGORY PIE & RETRO CASH RUNRATE BARS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* PIE CHART SECTION */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide mb-1">Outflow Allocations Distribution</h2>
          <p className="text-[10px] text-slate-500 mb-4">Pie ratio of expenditures in current ledger cycles</p>
          
          <div className="h-64 relative flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={categoryColorMap[entry.name] || COLORS[index % COLORS.length]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltipPie />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-500 text-center py-10">
                No active expenditures logged this cycle. Try importing a statement!
              </div>
            )}
          </div>

          {/* CUSTOM LEGEND */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-slate-350 px-2">
            {pieData.map((entry, idx) => {
              const color = categoryColorMap[entry.name] || COLORS[idx % COLORS.length];
              const percentage = data.totalExpenses > 0 ? ((entry.value / data.totalExpenses) * 100).toFixed(1) : '0';
              return (
                <div key={idx} className="flex items-center gap-1.5 overflow-hidden text-ellipsis">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="truncate text-slate-300">{entry.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono font-medium shrink-0 ml-auto">{percentage}%</span>
                </div>
              );
            })}
          </div>

        </div>

        {/* MONTH-OVER-MONTH INFLOW VS OUTFLOW TREND BARS */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide mb-1">MoM cash allocation run-rates</h2>
          <p className="text-[10px] text-slate-500 mb-4">Historical comparison of aggregate inflows vs outflows</p>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.monthlyTrends}
                margin={{ top: 10, right: 10, left: -10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${v/1000}k`} tickLine={false} />
                <Tooltip formatter={(value: number) => [formatCurrency(value), '']} labelStyle={{ color: '#94a3b8' }} contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '8px' }} />
                <Legend iconSize={10} verticalAlign="top" height={36} formatter={(value) => <span className="text-xs text-slate-300 capitalize">{value}</span>} />
                <Bar dataKey="income" name="Inflows" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Outflows" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

        </div>

      </div>

      {/* HORIZONTAL BUDGET VS ACTUAL VALUE SPENDING BAR BARRIERS */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
              Budget Target vs Actual Expenditure Ceilings
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">Category budget envelopes contrasted directly with logged cash debit events</p>
          </div>
          <span className="text-[10px] font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
            {budgetVsSpendData.filter(i => i.overruns).length} overruns active
          </span>
        </div>

        <div className="h-96 mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={budgetVsSpendData}
              margin={{ top: 5, right: 15, left: 15, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" stroke="#64748b" fontSize={10} tickFormatter={(v) => `₹${v}`} tickLine={false} />
              <YAxis dataKey="category" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={100} />
              <Tooltip content={<CustomTooltipDelta />} />
              <Legend verticalAlign="top" height={36} />
              <Bar dataKey="Budget" fill="#334155" radius={[0, 4, 4, 0]} barSize={8} />
              <Bar dataKey="Actual" fill="#a855f7" radius={[0, 4, 4, 0]} barSize={8}>
                {budgetVsSpendData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.overruns ? '#f43f5e' : (categoryColorMap[entry.category] || '#10b981')} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 p-3 bg-red-950/20 border border-red-500/20 text-xs rounded-lg flex items-center gap-2 text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Pink bars indicate categories exceeding designated ceilings. Reducing active ordering sequences immediately recovers savings buffers.</span>
        </div>
      </div>

    </div>
  );
}
