export interface User {
  id: string;
  username: string;
  email: string;
  isAdmin?: boolean;
}

export type DebitCredit = 'debit' | 'credit';

export interface Transaction {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  amount: number;
  type: DebitCredit;
  category: string;
  rawNarration?: string;
  isCustomized?: boolean;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  matchKeywords: string[];
  monthlyBudget: number;
}

export interface MoneyLeak {
  id: string;
  title: string;
  description: string;
  monthlyCost: number;
  annualImpact: number;
  lifetimeImpact: number;
  category: string;
  severity: 'high' | 'medium' | 'low';
}

export interface SpendingAnomaly {
  id: string;
  title: string;
  description: string;
  type: string; // 'weekend-overspending' | 'late-night' | 'post-salary-splurge' | 'misc'
  severity: 'high' | 'medium' | 'low';
  impactPercentage: number;
  details: string;
}

export interface FinancialHealthScore {
  score: number;
  grade: 'Excellent' | 'Good' | 'Average' | 'Poor';
  components: {
    savingsRate: number; // 0-100
    emergencyFund: number; // 0-100
    spendingDiscipline: number; // 0-100
    investmentConsistency: number; // 0-100
    trendsScore: number; // 0-100
    debtBurden: number; // 0-100
  };
  reasons: string[];
}

export interface FuturePrediction {
  endOfMonthBalance: number;
  expectedExpenses: number;
  cashFlowTrend: 'stable' | 'decreasing' | 'increasing';
  isBelowThreshold: boolean;
  thresholdValue: number;
  message: string;
}

export interface SavingsOpportunity {
  id: string;
  title: string;
  action: string;
  annualSavings: number;
  monthlySavings: number;
  category: string;
}

export interface FinancialHabitStreak {
  id: string;
  name: string;
  icon: string;
  currentStreak: number;
  bestStreak: number;
  category: string;
  description: string;
  status: 'active' | 'inactive';
}

export interface Recommendation {
  id: string;
  title: string;
  text: string;
  priority: 'high' | 'medium' | 'low';
  impactAmount: number;
  category: string;
}

export interface DashboardData {
  healthScore: FinancialHealthScore;
  totalIncome: number;
  totalExpenses: number;
  savingsRate: number; // %
  leaks: MoneyLeak[];
  anomalies: SpendingAnomaly[];
  opportunities: SavingsOpportunity[];
  predictions: FuturePrediction;
  streaks: FinancialHabitStreak[];
  categoryTotals: Record<string, number>;
  monthlyTrends: Array<{
    month: string;
    income: number;
    expenses: number;
  }>;
}

export interface AdminSettings {
  categories: Category[];
  merchantMappings: Array<{ merchant: string; category: string }>;
  aiPromptTemplate: string;
}
