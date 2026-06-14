import { DashboardData, Transaction, User, AdminSettings } from '../types';

let currentToken = localStorage.getItem('spending_ai_token') || '';

export function setToken(token: string) {
  currentToken = token;
  if (token) {
    localStorage.setItem('spending_ai_token', token);
  } else {
    localStorage.removeItem('spending_ai_token');
  }
}

export function getToken(): string {
  return currentToken;
}

export function isLoggedIn(): boolean {
  return !!currentToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  
  if (currentToken) {
    headers.set('Authorization', `Bearer ${currentToken}`);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...options, headers });
  
  if (response.status === 401) {
    // Session token expired/invalid - clear credentials
    setToken('');
    // Dispatch custom event to let components force trigger login modal
    window.dispatchEvent(new Event('auth-expired'));
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || 'Your session expired. Please sign in again.');
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `HTTP error ${response.status}: Failed to complete operation.`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // --- Auth API ---
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setToken(data.token);
    return data;
  },

  async register(username: string, email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    });
    setToken(data.token);
    return data;
  },

  async logout() {
    setToken('');
    window.dispatchEvent(new Event('auth-logout'));
  },

  async getProfile(): Promise<{ user: User }> {
    return request<{ user: User }>('/api/auth/profile');
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return request<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // --- Spend Intel API ---
  async getDashboard(): Promise<DashboardData> {
    return request<DashboardData>('/api/dashboard');
  },

  // --- Transactions API ---
  async getTransactions(): Promise<Transaction[]> {
    return request<Transaction[]>('/api/transactions');
  },

  async addTransaction(tx: Omit<Transaction, 'id' | 'userId'>): Promise<Transaction> {
    return request<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(tx)
    });
  },

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<Transaction> {
    return request<Transaction>(`/api/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  async deleteTransaction(id: string): Promise<{ success: boolean; message: string }> {
    return request<{ success: boolean; message: string }>(`/api/transactions/${id}`, {
      method: 'DELETE'
    });
  },

  // --- Import API ---
  async importStatement(content: string): Promise<{ message: string; count: number; transactions: Transaction[] }> {
    return request<{ message: string; count: number; transactions: Transaction[] }>('/api/import/statement', {
      method: 'POST',
      body: JSON.stringify({ content })
    });
  },

  // --- Coach API ---
  async askCoach(query: string, conversationHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>): Promise<{ answer: string }> {
    return request<{ answer: string }>('/api/coach/ask', {
      method: 'POST',
      body: JSON.stringify({ query, conversationHistory })
    });
  },

  // --- Admin API ---
  async getAdminConfig(): Promise<AdminSettings> {
    return request<AdminSettings>('/api/admin/config');
  },

  async updateAdminConfig(settings: { aiPromptTemplate?: string; categories?: any[] }): Promise<{ success: boolean }> {
    return request<{ success: boolean }>('/api/admin/config', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
  },

  async getAdminUsers(): Promise<User[]> {
    return request<User[]>('/api/admin/users');
  },

  async matchMerchant(merchant: string, category: string): Promise<{ success: boolean }> {
    return request<{ success: boolean }>('/api/admin/match-merchant', {
      method: 'POST',
      body: JSON.stringify({ merchant, category })
    });
  }
};
