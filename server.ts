import express, { Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { db } from './server/db';
import { calculateDashboardData } from './server/spendEngine';
import { requireAuth, signToken, verifyPassword, AuthRequest } from './server/authMiddleware';
import { askFinancialCoach, parseStatementWithAi } from './server/geminiService';

dotenv.config();

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '10mb' }));

// --- API ENDPOINTS ---

// Logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Authentication endpoints
app.post('/api/auth/register', (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email and password are required.' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const newUser = db.createUser(username, email, password);
    const token = signToken({ userId: newUser.id, email: newUser.email, isAdmin: newUser.isAdmin });
    
    res.status(201).json({ token, user: newUser });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to complete registration.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials. User not found.' });
    }

    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid password. Try again.' });
    }

    const token = signToken({ userId: user.id, email: user.email, isAdmin: user.isAdmin });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, isAdmin: user.isAdmin } });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'An error occurred during authentication.' });
  }
});

app.post('/api/auth/forgot-password', (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Registered email address is required.' });
    }
    const user = db.findUserByEmail(email);
    if (user) {
      // In a real application we would mail a token, since it is a prototype we just acknowledge or reset it!
      res.json({ message: 'If this email is verified, password recovery instructions will contain a restock link inside shortly.' });
    } else {
      res.status(404).json({ error: 'No account discovered with this financial email registration.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/profile', requireAuth, (req: AuthRequest, res) => {
  try {
    const user = db.findUserById(req.userId!);
    if (!user) {
      return res.status(404).json({ error: 'User profiles could not be resolved from active token.' });
    }
    res.json({ user: { id: user.id, username: user.username, email: user.email, isAdmin: user.isAdmin } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Spending Intelligence Dashboard endpoint
app.get('/api/dashboard', requireAuth, (req: AuthRequest, res) => {
  try {
    const dashboardData = calculateDashboardData(req.userId!);
    res.json(dashboardData);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to synthesize spending dashboard metrics.' });
  }
});

// Transactions REST API CRUD operations
app.get('/api/transactions', requireAuth, (req: AuthRequest, res) => {
  try {
    const list = db.getTransactions(req.userId!);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/transactions', requireAuth, (req: AuthRequest, res) => {
  try {
    const { date, merchant, amount, type, category, rawNarration } = req.body;
    if (!date || !merchant || amount === undefined || !type || !category) {
      return res.status(400).json({ error: 'Date, merchant, amount, type, and category are required.' });
    }

    const tx = db.addTransaction(req.userId!, {
      date,
      merchant,
      amount: parseFloat(amount),
      type: type as 'debit' | 'credit',
      category,
      rawNarration: rawNarration || `Manual input UPI transaction`
    });

    res.status(201).json(tx);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/transactions/:id', requireAuth, (req: AuthRequest, res) => {
  try {
    const txId = req.params.id;
    const { date, merchant, amount, type, category } = req.body;
    
    const updates: any = {};
    if (date) updates.date = date;
    if (merchant) updates.merchant = merchant;
    if (amount !== undefined) updates.amount = parseFloat(amount);
    if (type) updates.type = type;
    if (category) updates.category = category;

    const updated = db.updateTransaction(req.userId!, txId, updates);
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/transactions/:id', requireAuth, (req: AuthRequest, res) => {
  try {
    const txId = req.params.id;
    const deleted = db.deleteTransaction(req.userId!, txId);
    if (deleted) {
      res.json({ success: true, message: 'Transaction record successfully cleared.' });
    } else {
      res.status(404).json({ error: 'Transaction element not found under this user account.' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Bank Statement Import endpoint
app.post('/api/import/statement', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Complete bank statement textual log is required.' });
    }

    console.log(`Processing imported statement for user ${req.userId} (Text length: ${content.length})`);
    const parsedTransactions = await parseStatementWithAi(content);
    
    if (parsedTransactions.length === 0) {
      return res.status(400).json({ error: 'No transaction entries could be extracted from this copy. Check file format.' });
    }

    // Add them to database
    const savedList = [];
    for (const tx of parsedTransactions) {
      const added = db.addTransaction(req.userId!, {
        date: tx.date || new Date().toISOString().split('T')[0],
        merchant: tx.merchant || 'Unidentified Merchant',
        amount: Math.abs(tx.amount || 0),
        type: (tx.type || 'debit') as 'debit' | 'credit',
        category: tx.category || 'Shopping',
        rawNarration: tx.rawNarration || 'Imported via Spending AI text payload'
      });
      savedList.push(added);
    }

    res.status(201).json({
      message: `Parsed successfully! Imported ${savedList.length} normalized transaction logs.`,
      count: savedList.length,
      transactions: savedList
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Statement tokenizer failed compilation.' });
  }
});

// AI Financial Coach Chat Endpoint
app.post('/api/coach/ask', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { query, conversationHistory = [] } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query is required for AI Financial Coach.' });
    }

    // Gather user spending state summary for model enrichment context
    const summaryStats = calculateDashboardData(req.userId!);
    const ctxString = `
    User Profile: ${req.userEmail}
    Month Expenditures: ₹${summaryStats.totalExpenses}
    Month Credits: ₹${summaryStats.totalIncome}
    Ref Savings Rate: ${summaryStats.savingsRate}%
    Health Category Score: ${summaryStats.healthScore.score}/100 [Level: ${summaryStats.healthScore.grade}]
    Major Detected Money Leaks:
    ${summaryStats.leaks.map(l => `- [${l.category}] ${l.title}: Monthly cost of ₹${l.monthlyCost}`).join('\n')}
    Major Anomalies:
    ${summaryStats.anomalies.map(a => `- ${a.title}: ${a.details}`).join('\n')}
    Recommended Savings Opportunities:
    ${summaryStats.opportunities.map(o => `- ${o.title}: Action: ${o.action} (Saves ₹${o.monthlySavings}/mo)`).join('\n')}
    Future Forecast End of Month Projection:
    ${summaryStats.predictions.message}
    `;

    const customPromptTemplate = db.getAiPromptTemplate();

    console.log(`Querying AI Coach for user: ${req.userEmail}`);
    const responseText = await askFinancialCoach(
      conversationHistory,
      ctxString,
      query,
      customPromptTemplate
    );

    res.json({ answer: responseText });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to trigger Gemini API.' });
  }
});

// Admin Configuration Panel CRM endpoints
const verifyAdmin = (req: AuthRequest, res: Response, next: any) => {
  if (!req.isAdmin) {
    return res.status(403).json({ error: 'Strict Administrative override privileges required.' });
  }
  next();
};

app.get('/api/admin/config', requireAuth, verifyAdmin, (req: AuthRequest, res) => {
  try {
    res.json({
      categories: db.getCategories(),
      merchantMappings: db.getMerchantMappings(),
      aiPromptTemplate: db.getAiPromptTemplate()
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/config', requireAuth, verifyAdmin, (req: AuthRequest, res) => {
  try {
    const { aiPromptTemplate, categories } = req.body;
    
    if (aiPromptTemplate !== undefined) {
      db.updateAiPromptTemplate(aiPromptTemplate);
    }

    if (categories && Array.isArray(categories)) {
      for (const cat of categories) {
        if (cat.id) {
          db.updateCategory(cat.id, {
            name: cat.name,
            color: cat.color,
            monthlyBudget: parseFloat(cat.monthlyBudget)
          });
        }
      }
    }

    res.json({ success: true, message: 'Administrative parameters successfully adjusted.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/admin/users', requireAuth, verifyAdmin, (req: AuthRequest, res) => {
  try {
    const users = db.getUsers().map(u => ({ id: u.id, username: u.username, email: u.email, isAdmin: u.isAdmin }));
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/match-merchant', requireAuth, verifyAdmin, (req: AuthRequest, res) => {
  try {
    const { merchant, category } = req.body;
    if (!merchant || !category) {
      return res.status(400).json({ error: 'Merchant pattern and Target category matches are required.' });
    }
    db.addMerchantMapping(merchant, category);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Vite server linkage or SPA static fallback
async function startViteServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log('Vite server mounted on Express successfully in Dev Mode.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving compiled assets from dist/ folder successfully in Production Mode.');
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-Stack Spending App listening at http://0.0.0.0:${PORT}`);
  });
}

startViteServer().catch(err => {
  console.error("Express startup crashed or encountered errors:", err);
});
