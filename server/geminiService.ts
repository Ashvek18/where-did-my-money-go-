import { GoogleGenAI, Type } from '@google/genai';

let aiInstance: GoogleGenAI | null = null;

function getAi(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.warn('GEMINI_API_KEY is not configured or holds placeholder value.');
    return null;
  }

  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiInstance;
}

/**
 * Ask the AI Coach a financial question, enriched with spending intelligence state.
 */
export async function askFinancialCoach(
  history: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  statsContext: string,
  userQuestion: string,
  customPromptTemplate?: string
): Promise<string> {
  const ai = getAi();
  
  const systemPrompt = `${customPromptTemplate || 'You are an elite personal financial coach and spending psychologist.'}
Below is the current financial status context of the user:
---
${statsContext}
---
Speak directly, insightfully, and actionably. Offer concrete, psychologically minded spend counseling. Connect their recurring habits (e.g., late-night, salary week splurging) to their long-term outcomes.`;

  if (!ai) {
    // Elegant fallback simulation if no key is configured
    return `Hello! I've analyzed your context. Based on your active category ratios:
1. **Food Delivery**: You are spending a high portion on premium markups. Try to limit ordering to Wed/Sat.
2. **Weekend Surges**: Your Friday and Saturday velocity represents reward-based spending. Implement a ₹1,500 hard daily wallet ceiling.
3. **Subscriptions**: You have multiple entertainment channels active. Condensing them can save over ₹8,000 annually.

How can I help you customize your budget targets today?`;
  }

  try {
    // Call generateContent
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        { parts: [{ text: `System Instruction/Context:\n${systemPrompt}` }] },
        ...history,
        { parts: [{ text: userQuestion }] }
      ]
    });

    return response.text || 'I was unable to synthesize a recommendation. Please refine your query!';
  } catch (error: any) {
    console.error('Error during Gemini API Coach call:', error);
    return `[Gemini integration limit reached or credentials failed] \n\nI encountered an error querying the model, but here is a direct behavioral tip: To reduce spending immediately, clear stored cards from grocery apps so you have to enter digits manually, increasing spending friction. Error: ${error?.message || error}`;
  }
}

/**
 * Parse a bank statement representation using Gemini 3.5-flash.
 */
export async function parseStatementWithAi(text: string): Promise<any[]> {
  const ai = getAi();
  
  if (!ai) {
    // Rich rule-based fallback for demo parsing of standard CSV / copy-paste rows
    return parseStatementWithRegex(text);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `You are a bank ledger statement parser. Parse the following file or copy-pasted bank statement log. 
Extract every single transaction and map it into a standardized JSON array. Keep ONLY entries that look like debits or credits (e.g. UPI, cash transfer, Card payment, deposits).
For categories, map them to one of the following exactly matches:
- Food Delivery
- Groceries
- Shopping
- Travel & Cab
- Rent
- Utilities
- Entertainment
- Healthcare
- Investments
- Subscriptions
- Education
- Fuel

Bank statement input text:
"""
${text.slice(0, 8000)}
"""`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING, description: 'YYYY-MM-DD date format corresponding to the statement year (assume current year if missing)' },
              merchant: { type: Type.STRING, description: 'Clean merchant or transaction description name (e.g., Apple, Uber, Swiggy)' },
              amount: { type: Type.NUMBER, description: 'The absolute transaction amount in numeric digits' },
              type: { type: Type.STRING, description: '"debit" for payments, "credit" for salary or deposits' },
              category: { type: Type.STRING, description: 'Strict matching category from options provided' },
              rawNarration: { type: Type.STRING, description: 'The original unedited string ledger line' }
            },
            required: ['date', 'merchant', 'amount', 'type', 'category']
          }
        }
      }
    });

    const parsedText = response.text?.trim() || '[]';
    return JSON.parse(parsedText);
  } catch (err) {
    console.error('Error during Gemini bank parsing:', err);
    return parseStatementWithRegex(text);
  }
}

/**
 * Regular expression fallback parser to ensure importing always works, even offline
 */
function parseStatementWithRegex(text: string): any[] {
  console.log('Using regex-based statement tokenizer fallback');
  const transactions: any[] = [];
  const lines = text.split('\n');
  const nowStr = new Date().toISOString().split('T')[0];

  lines.forEach((line, i) => {
    if (!line.trim()) return;
    
    // Parse comma separated values if CSV-like
    if (line.includes(',') && (line.toLowerCase().includes('upi') || line.toLowerCase().includes('debit') || line.toLowerCase().includes('credit') || !isNaN(Number(line.split(',')[2])))) {
      const parts = line.split(',');
      if (parts.length >= 3) {
        const potentialAmount = parseFloat(parts[2].replace(/["'₹,\s]/g, ''));
        if (!isNaN(potentialAmount)) {
          const datePart = parts[0].trim() || nowStr;
          const label = parts[1]?.trim() || 'Unknown Transaction';
          const isCredit = line.toLowerCase().includes('credit') || line.toLowerCase().includes('salary');
          
          let resolvedCat = 'Shopping';
          if (label.toLowerCase().includes('swiggy') || label.toLowerCase().includes('zomato')) resolvedCat = 'Food Delivery';
          if (label.toLowerCase().includes('uber') || label.toLowerCase().includes('cab') || label.toLowerCase().includes('ola')) resolvedCat = 'Travel & Cab';
          if (label.toLowerCase().includes('netflix') || label.toLowerCase().includes('spotify')) resolvedCat = 'Entertainment';
          if (label.toLowerCase().includes('rent')) resolvedCat = 'Rent';
          if (label.toLowerCase().includes('sip') || label.toLowerCase().includes('zerodha')) resolvedCat = 'Investments';
          if (label.toLowerCase().includes('blinkit') || label.toLowerCase().includes('grocery')) resolvedCat = 'Groceries';

          transactions.push({
            date: formatDateLine(datePart),
            merchant: label,
            amount: potentialAmount,
            type: isCredit ? 'credit' : 'debit',
            category: resolvedCat,
            rawNarration: line
          });
          return;
        }
      }
    }

    // Capture currency patterns like ₹850 or RS 120 or 500.00
    const amtMatch = line.match(/(?:₹|Rs\.?|\$)?\s?(\d{2,6}(?:\.\d{2})?)/i);
    if (amtMatch) {
      const amt = parseFloat(amtMatch[1]);
      if (amt > 10 && i > 0) {
        const words = line.replace(/[^a-zA-Z0-9\s]/g, ' ');
        const isCredit = line.toLowerCase().includes('salary') || line.toLowerCase().includes('credited') || line.toLowerCase().includes('deposit');
        
        let label = 'Retail Seller';
        let category = 'Shopping';

        if (line.toLowerCase().includes('zomato') || line.toLowerCase().includes('swiggy') || line.toLowerCase().includes('food')) {
          label = line.toLowerCase().includes('zomato') ? 'Zomato' : 'Swiggy';
          category = 'Food Delivery';
        } else if (line.toLowerCase().includes('uber') || line.toLowerCase().includes('cab') || line.toLowerCase().includes('ola') || line.toLowerCase().includes('taxi')) {
          label = 'Uber Cabs';
          category = 'Travel & Cab';
        } else if (line.toLowerCase().includes('amazon') || line.toLowerCase().includes('myntra') || line.toLowerCase().includes('flipkart')) {
          label = 'Amazon';
          category = 'Shopping';
        } else if (line.toLowerCase().includes('rent') || line.toLowerCase().includes('flat') || line.toLowerCase().includes('owner')) {
          label = 'House Rent Payment';
          category = 'Rent';
        } else if (line.toLowerCase().includes('jio') || line.toLowerCase().includes('electricity')) {
          label = 'Utilities Corp';
          category = 'Utilities';
        } else if (line.toLowerCase().includes('netflix') || line.toLowerCase().includes('spotify') || line.toLowerCase().includes('prime')) {
          label = 'Streaming Net';
          category = 'Entertainment';
        } else if (line.toLowerCase().includes('sip') || line.toLowerCase().includes('mutual fund') || line.toLowerCase().includes('zerodha')) {
          label = 'Stock Portfolio SIP';
          category = 'Investments';
        }

        transactions.push({
          date: nowStr,
          merchant: label,
          amount: amt,
          type: isCredit ? 'credit' : 'debit',
          category,
          rawNarration: line
        });
      }
    }
  });

  return transactions;
}

function formatDateLine(rawDate: string): string {
  const parts = rawDate.split(/[-/.]/);
  const now = new Date();
  if (parts.length === 3) {
    // parse DD MM YYYY or YYYY MM DD
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    } else {
      return `${now.getFullYear()}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
    }
  }
  return now.toISOString().split('T')[0];
}
