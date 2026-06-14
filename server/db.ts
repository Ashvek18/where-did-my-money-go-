import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { 
  User, 
  Transaction, 
  Category, 
  MoneyLeak, 
  SpendingAnomaly, 
  SavingsOpportunity, 
  FinancialHealthScore, 
  FuturePrediction, 
  FinancialHabitStreak, 
  Recommendation 
} from '../src/types';

const STORE_PATH = path.join(process.cwd(), 'data', 'store.json');

// Interface for database structure
interface DatabaseSchema {
  users: Array<User & { passwordHash: string }>;
  transactions: Transaction[];
  categories: Category[];
  merchantMappings: Array<{ merchant: string; category: string }>;
  aiPromptTemplate: string;
  streaks: Record<string, FinancialHabitStreak[]>; // userId -> streaks
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Food Delivery', color: '#f97316', matchKeywords: ['zomato', 'swiggy', 'ubereats', 'delivery', 'grubhub', 'doordash', 'food', 'restaurant'], monthlyBudget: 10000 },
  { id: '2', name: 'Groceries', color: '#22c55e', matchKeywords: ['supermarket', 'mart', 'grocer', 'walmart', 'costco', 'blinkit', 'instamart', 'zepto'], monthlyBudget: 15000 },
  { id: '3', name: 'Shopping', color: '#3b82f6', matchKeywords: ['amazon', 'flipkart', 'myntra', 'shopping', 'apparel', 'retail', 'zara', 'h&m'], monthlyBudget: 12000 },
  { id: '4', name: 'Travel & Cab', color: '#a855f7', matchKeywords: ['uber', 'ola', 'rapido', 'taxi', 'cab', 'flight', 'airline', 'irctc', 'train'], monthlyBudget: 8000 },
  { id: '5', name: 'Rent', color: '#6366f1', matchKeywords: ['rent', 'owner', 'landlord', 'housing', 'society'], monthlyBudget: 35000 },
  { id: '6', name: 'Utilities', color: '#06b6d4', matchKeywords: ['electricity', 'water', 'internet', 'wi-fi', 'broadband', 'recharge', 'power', 'telecom'], monthlyBudget: 5000 },
  { id: '7', name: 'Entertainment', color: '#ec4899', matchKeywords: ['netflix', 'prime', 'spotify', 'movie', 'cinema', 'theatre', 'club', 'bar', 'pub'], monthlyBudget: 6000 },
  { id: '8', name: 'Healthcare', color: '#ef4444', matchKeywords: ['pharmacy', 'hospital', 'doctor', 'clinic', 'dentist', 'medical'], monthlyBudget: 4000 },
  { id: '9', name: 'Investments', color: '#10b981', matchKeywords: ['mutual fund', 'sip', 'stock', 'zerodha', 'groww', 'crypto', 'shares', 'pf'], monthlyBudget: 20000 },
  { id: '10', name: 'Subscriptions', color: '#f59e0b', matchKeywords: ['youtube premium', 'icloud', 'canva', 'chatgpt', 'github gpt', 'adobe', 'sass', 'zoom'], monthlyBudget: 3000 },
  { id: '11', name: 'Education', color: '#84cc16', matchKeywords: ['course', 'udemy', 'coursera', 'book', 'tuition', 'school', 'college', 'seminar'], monthlyBudget: 5000 },
  { id: '12', name: 'Fuel', color: '#eab308', matchKeywords: ['petrol', 'diesel', 'fuel', 'shell', 'hpc', 'bp', 'cng'], monthlyBudget: 6000 }
];

const DEFAULT_MERCHANT_MAPPINGS = [
  { merchant: 'Swiggy', category: 'Food Delivery' },
  { merchant: 'Zomato', category: 'Food Delivery' },
  { merchant: 'Amazon', category: 'Shopping' },
  { merchant: 'Uber', category: 'Travel & Cab' },
  { merchant: 'Netflix', category: 'Entertainment' },
  { merchant: 'Spotify', category: 'Entertainment' },
  { merchant: 'Blinkit', category: 'Groceries' },
  { merchant: 'Zepto', category: 'Groceries' },
  { merchant: 'Shell Petrol', category: 'Fuel' }
];

const DEFAULT_AI_PROMPT_TEMPLATE = `You are an elite, wise personal financial coach and spending psychologist.
Analyze the user's spending data, money leaks, health score, and anomalies.
Provide deep, actionable, psychological insights into why they spend, where they can optimize, and how to reach their target.
Do not output generic budgeting rules (like e.g. "make a list"). Instead, give high-context, direct, sometimes humorous, but always deeply supportive analysis.
Keep recommendations realistic, concrete, and split into clear action items. Include exact potential savings calculated.`;

// Seed data helper
const generateSeedTransactions = (userId: string): Transaction[] => {
  const transactions: Transaction[] = [];
  const now = new Date();
  
  // Set coordinates
  const last3MonthDays = 90;
  
  // Salary credit every 30 days
  for (let i = 0; i < 3; i++) {
    const salaryDate = new Date(now);
    salaryDate.setDate(now.getDate() - (i * 30) - (now.getDate() % 30) + 1); // Salary on 1st of month
    transactions.push({
      id: `t-salary-${i}`,
      userId,
      date: salaryDate.toISOString().split('T')[0],
      merchant: 'TCS Salary Credit',
      amount: 120000,
      type: 'credit',
      category: 'Investments',
      rawNarration: 'NEFT DEPOSIT FROM TCS CORP'
    });
  }

  // Rent payment on 3rd of month
  for (let i = 0; i < 3; i++) {
    const rentDate = new Date(now);
    rentDate.setDate(now.getDate() - (i * 30) - (now.getDate() % 30) + 3);
    transactions.push({
      id: `t-rent-${i}`,
      userId,
      date: rentDate.toISOString().split('T')[0],
      merchant: 'House Rent HDFC',
      amount: 32000,
      type: 'debit',
      category: 'Rent',
      rawNarration: 'RENT DEBIT UPI TO LANDLORD'
    });
  }

  // Regular unnecessary subscriptions (Leaking subscriptions)
  const subs = [
    { merchant: 'Netflix India', amount: 649, category: 'Entertainment', raw: 'RECURRING CARDS DEBIT NETFLIX' },
    { merchant: 'Spotify Premium', amount: 119, category: 'Entertainment', raw: 'DEBIT CARD SPOTIFY SWEDEN' },
    { merchant: 'YouTube Premium', amount: 129, category: 'Entertainment', raw: 'GOOGLE TRANSACTION YOUTUBE' },
    { merchant: 'Amazon Prime', amount: 299, category: 'Entertainment', raw: 'AMAZON PRIME MEMBER UPI' },
    { merchant: 'Unused Club Gym', amount: 2500, category: 'Subscriptions', raw: 'UPI MANDATE CLUB GYM GOLDEN' }
  ];

  subs.forEach((sub, subIdx) => {
    for (let m = 0; m < 3; m++) {
      const subDate = new Date(now);
      subDate.setDate(now.getDate() - (m * 30) - 10); // Day 10 of each month
      transactions.push({
        id: `t-sub-${subIdx}-${m}`,
        userId,
        date: subDate.toISOString().split('T')[0],
        merchant: sub.merchant,
        amount: sub.amount,
        type: 'debit',
        category: sub.category,
        rawNarration: sub.raw
      });
    }
  });

  // Food and Drink (Delivery) - highly frequent "money leak"
  // Let's seed frequent orders: swiggy, zomato, late night, weekend overspends
  const foodMerchants = ['Zomato Delivery', 'Swiggy Food', 'McDonalds UPI', 'Starbucks Coffee', 'Dominoes Pizza'];
  for (let d = 0; d < last3MonthDays; d++) {
    const activeDate = new Date(now);
    activeDate.setDate(now.getDate() - d);
    
    const dayOfWeek = activeDate.getDay(); // 0 IS Sunday, 6 is Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    // Day of salary credit (first 5 days splurging indicator)
    const isPostSalary = activeDate.getDate() >= 1 && activeDate.getDate() <= 6;

    // Generate random orders
    // In weekend: higher probability and higher amount
    // In post-salary: even higher splurging
    let orderProb = 0.25;
    if (isWeekend) orderProb = 0.6;
    if (isPostSalary) orderProb += 0.15;

    if (Math.random() < orderProb) {
      const isLateNight = Math.random() < 0.35; // 35% late night
      const foodItem = foodMerchants[Math.floor(Math.random() * foodMerchants.length)];
      
      let baseAmount = 250 + Math.random() * 400;
      if (isWeekend) baseAmount *= 1.4; // spend more on weekend
      if (isPostSalary) baseAmount *= 1.3; // splurging effect
      if (isLateNight) baseAmount += 150; // extra midnight charge / larger orders

      const formattedHour = isLateNight ? '23:42' : '13:15';

      transactions.push({
        id: `t-food-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: isLateNight ? `${foodItem} (Late-Night)` : foodItem,
        amount: Math.round(baseAmount),
        type: 'debit',
        category: 'Food Delivery',
        rawNarration: `UPI DEBIT ${foodItem.toUpperCase()} AT ${formattedHour}`
      });
    }

    // Grocery shopping at Blinkit/instamart - twice a week
    if (d % 4 === 0) {
      const grocMerchant = Math.random() > 0.5 ? 'Blinkit Delivery' : 'Instamart Grocery';
      const grocAmount = 600 + Math.random() * 1500;
      transactions.push({
        id: `t-groc-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: grocMerchant,
        amount: Math.round(grocAmount),
        type: 'debit',
        category: 'Groceries',
        rawNarration: `IMMEDIATE MART ORDER ONLINE ${grocMerchant}`
      });
    }

    // Impulse Shopping on Amazon - especially late at night/weekends
    if (d % 7 === 2) {
      const shopProb = isPostSalary ? 0.8 : 0.4;
      if (Math.random() < shopProb) {
        const isLateNightImpulse = Math.random() > 0.5;
        let shopAmount = 500 + Math.random() * 3500;
        if (isLateNightImpulse) shopAmount = 1500 + Math.random() * 4500; // heavier impulse after hours
        
        transactions.push({
          id: `t-shop-${d}`,
          userId,
          date: activeDate.toISOString().split('T')[0],
          merchant: isLateNightImpulse ? 'Amazon Pay (Late-Night Impulse)' : 'Amazon India Shopping',
          amount: Math.round(shopAmount),
          type: 'debit',
          category: 'Shopping',
          rawNarration: `AMAZON PAY SPLURGE ORDER ${isLateNightImpulse ? '11:58PM' : '02:30PM'}`
        });
      }
    }

    // Travel (Cabs) Uber/Ola
    if (d % 3 === 1) {
      const travelAmt = 150 + Math.random() * 450;
      transactions.push({
        id: `t-cab-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: 'Uber Rides',
        amount: Math.round(travelAmt),
        type: 'debit',
        category: 'Travel & Cab',
        rawNarration: `CAB SERVICE DEBIT WIRE UBER`
      });
    }

    // Utilities bills (Electricity, Internet once a month)
    if (activeDate.getDate() === 8) {
      transactions.push({
        id: `t-elec-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: 'Electricity Board State',
        amount: 3200,
        type: 'debit',
        category: 'Utilities',
        rawNarration: `BILLPAY POWER STATE TRANS`
      });
      transactions.push({
        id: `t-net-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: 'Jio Fibernet Broadband',
        amount: 1180,
        type: 'debit',
        category: 'Utilities',
        rawNarration: `UPI AUTOJIO FIBER BROADBAND`
      });
    }

    // Investment (SIP) on 5th of each month
    if (activeDate.getDate() === 5) {
      transactions.push({
        id: `t-sip-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: 'Nippon India MF SIP',
        amount: 15000,
        type: 'debit',
        category: 'Investments',
        rawNarration: `AUTO SIP NIPPON SMALL CAP`
      });
      transactions.push({
        id: `t-stocks-${d}`,
        userId,
        date: activeDate.toISOString().split('T')[0],
        merchant: 'Zerodha Funds Transfer',
        amount: 8000,
        type: 'debit',
        category: 'Investments',
        rawNarration: `UPI DEBIT ZERODHA BROKERAGE`
      });
    }
  }

  // Sort transactions by date descending
  return transactions.sort((a, b) => b.date.localeCompare(a.date));
};

const DEFAULT_STREAKS = (userId: string): FinancialHabitStreak[] => [
  {
    id: 's-savings',
    name: 'Savings Discipline Streak',
    icon: 'piggy-bank',
    currentStreak: 3, // 3 months saving >20%
    bestStreak: 5,
    category: 'savings',
    description: 'Keep your net savings rate above 20% of income',
    status: 'active'
  },
  {
    id: 's-leak',
    name: 'Food Leak Buster',
    icon: 'shield-alert',
    currentStreak: 12, // 12 days without high-ticket late-night orders
    bestStreak: 15,
    category: 'spending',
    description: 'Avoid double-ordering food delivery on the same day',
    status: 'active'
  },
  {
    id: 's-invest',
    name: 'Consistency Investor',
    icon: 'trending-up',
    currentStreak: 4, // 4 consecutive months of Zerodha/SIP credits
    bestStreak: 4,
    category: 'investment',
    description: 'Ensure Mutual Funds/SIP credits execute every month',
    status: 'active'
  },
  {
    id: 's-budget',
    name: 'Budget Master',
    icon: 'calendar-days',
    currentStreak: 1, // month tracking budget
    bestStreak: 2,
    category: 'budget',
    description: 'Stay under custom budget ceilings for Shopping and Delivery',
    status: 'active'
  }
];

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = {
      users: [],
      transactions: [],
      categories: DEFAULT_CATEGORIES,
      merchantMappings: DEFAULT_MERCHANT_MAPPINGS,
      aiPromptTemplate: DEFAULT_AI_PROMPT_TEMPLATE,
      streaks: {}
    };
    this.init();
  }

  private init() {
    try {
      const dir = path.dirname(STORE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        this.data = JSON.parse(raw);
        console.log('Database loaded successfully, user count:', this.data.users.length);
      } else {
        // Seed default system user
        const systemUserId = 'user-default';
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.pbkdf2Sync('password123', salt, 1000, 64, 'sha512').toString('hex');

        const firstUser = {
          id: systemUserId,
          username: 'John Doe',
          email: 'demo@spending.ai',
          passwordHash: `${salt}.${hash}`,
          isAdmin: true
        };

        this.data.users.push(firstUser);
        this.data.transactions = generateSeedTransactions(systemUserId);
        this.data.streaks[systemUserId] = DEFAULT_STREAKS(systemUserId);
        this.save();
        console.log('Database store created and seeded successfully with demo data!');
      }
    } catch (err) {
      console.error('Error during database initialization:', err);
    }
  }

  public save() {
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database to disk:', err);
    }
  }

  // --- Users CRUD ---
  public getUsers() {
    return this.data.users;
  }

  public findUserById(id: string) {
    return this.data.users.find(u => u.id === id);
  }

  public findUserByEmail(email: string) {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public createUser(username: string, email: string, passwordPlain: string): User {
    const existing = this.findUserByEmail(email);
    if (existing) {
      throw new Error('User with this email already exists.');
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(passwordPlain, salt, 1000, 64, 'sha512').toString('hex');

    const newId = `user-${crypto.randomBytes(8).toString('hex')}`;
    const newUser = {
      id: newId,
      username,
      email,
      passwordHash: `${salt}.${hash}`,
      isAdmin: false
    };

    this.data.users.push(newUser);
    
    // Seed initial dummy transaction history for the new user so they aren't faced with an empty screen!
    this.data.transactions.push(...generateSeedTransactions(newId));
    this.data.streaks[newId] = DEFAULT_STREAKS(newId);

    this.save();
    return { id: newUser.id, username: newUser.username, email: newUser.email, isAdmin: newUser.isAdmin };
  }

  // --- Transactions CRUD ---
  public getTransactions(userId: string) {
    return this.data.transactions.filter(t => t.userId === userId);
  }

  public addTransaction(userId: string, tx: Omit<Transaction, 'id' | 'userId'>): Transaction {
    const id = `tx-${crypto.randomBytes(8).toString('hex')}`;
    const newTx: Transaction = {
      ...tx,
      id,
      userId
    };
    this.data.transactions.unshift(newTx); // Add to beginning (newest first)
    this.save();
    return newTx;
  }

  public updateTransaction(userId: string, txId: string, updates: Partial<Transaction>): Transaction {
    const idx = this.data.transactions.findIndex(t => t.id === txId && t.userId === userId);
    if (idx === -1) {
      throw new Error('Transaction not found');
    }
    this.data.transactions[idx] = {
      ...this.data.transactions[idx],
      ...updates,
      isCustomized: true
    };
    this.save();
    return this.data.transactions[idx];
  }

  public deleteTransaction(userId: string, txId: string) {
    const filtered = this.data.transactions.filter(t => !(t.id === txId && t.userId === userId));
    const wasDeleted = filtered.length !== this.data.transactions.length;
    this.data.transactions = filtered;
    this.save();
    return wasDeleted;
  }

  // --- Categories CRM ---
  public getCategories() {
    return this.data.categories;
  }

  public updateCategory(catId: string, updates: Partial<Category>): Category {
    const idx = this.data.categories.findIndex(c => c.id === catId);
    if (idx === -1) {
      throw new Error('Category not found');
    }
    this.data.categories[idx] = {
      ...this.data.categories[idx],
      ...updates
    };
    this.save();
    return this.data.categories[idx];
  }

  public createCategory(name: string, color: string, matchKeywords: string[], monthlyBudget: number): Category {
    const id = `cat-${crypto.randomBytes(4).toString('hex')}`;
    const nextCat: Category = { id, name, color, matchKeywords, monthlyBudget };
    this.data.categories.push(nextCat);
    this.save();
    return nextCat;
  }

  public deleteCategory(catId: string) {
    this.data.categories = this.data.categories.filter(c => c.id !== catId);
    this.save();
  }

  // --- Merchant Mappings ---
  public getMerchantMappings() {
    return this.data.merchantMappings;
  }

  public addMerchantMapping(merchant: string, category: string) {
    // Remove if exists first
    this.data.merchantMappings = this.data.merchantMappings.filter(m => m.merchant.toLowerCase() !== merchant.toLowerCase());
    this.data.merchantMappings.push({ merchant, category });
    this.save();
    return this.data.merchantMappings;
  }

  public deleteMerchantMapping(merchant: string) {
    this.data.merchantMappings = this.data.merchantMappings.filter(m => m.merchant.toLowerCase() !== merchant.toLowerCase());
    this.save();
  }

  // --- AI Settings Configuration ---
  public getAiPromptTemplate() {
    return this.data.aiPromptTemplate;
  }

  public updateAiPromptTemplate(template: string) {
    this.data.aiPromptTemplate = template;
    this.save();
  }

  // --- Habit Streaks ---
  public getStreaks(userId: string): FinancialHabitStreak[] {
    if (!this.data.streaks[userId]) {
      this.data.streaks[userId] = DEFAULT_STREAKS(userId);
      this.save();
    }
    return this.data.streaks[userId];
  }

  public updateStreak(userId: string, streakId: string, currentStreak: number, bestStreak?: number) {
    const list = this.getStreaks(userId);
    const item = list.find(s => s.id === streakId);
    if (item) {
      item.currentStreak = currentStreak;
      if (bestStreak !== undefined) {
        item.bestStreak = bestStreak;
      } else if (currentStreak > item.bestStreak) {
        item.bestStreak = currentStreak;
      }
      this.save();
    }
    return list;
  }
}

export const db = new Database();
