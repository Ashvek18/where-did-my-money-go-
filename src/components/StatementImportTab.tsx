import { useState } from 'react';
import { api } from '../lib/api';
import { Transaction } from '../types';
import { 
  Upload, 
  FileText, 
  Loader2, 
  Sparkles, 
  CheckCircle, 
  Info, 
  RefreshCw,
  Maximize2
} from 'lucide-react';

interface StatementImportTabProps {
  onImportComplete: () => void;
}

export default function StatementImportTab({ onImportComplete }: StatementImportTabProps) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [loaderMessage, setLoaderMessage] = useState('');
  const [previewTxs, setPreviewTxs] = useState<Transaction[]>([]);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const sampleLedger = `DATE,PARTICULARS,AMOUNT,TYPE
2026-06-01,TCS salary,120000.00,CREDIT
2026-06-03,RENT HDFC CORP OWNER,32000.00,DEBIT
2026-06-05,SIP NIPPON MICRO CAP,15000.00,DEBIT
2026-06-05,SIP SMALL CAP GROWTH,10000.00,DEBIT
2026-06-10,Netflix card auto-pay,649.00,DEBIT
2026-06-11,Spotify premium charge,119.00,DEBIT
2026-06-11,Unused Club Gym,2500.00,DEBIT
2026-06-12,ZOMATO FOOD MIDNIGHT ORDER (Late-Night),890.00,DEBIT
2026-06-12,Swiggy breakfast combo,390.00,DEBIT
2026-06-12,Amazon Pay checkout (Late-Night Impulse),4200.00,DEBIT
2026-06-12,Uber ride office travel,450.00,DEBIT
2026-06-12,Blinkit quick delivery groceries,1250.00,DEBIT`;

  const loadSample = () => {
    setContent(sampleLedger);
    setErrorMsg('');
    setPreviewTxs([]);
    setSuccessCount(null);
  };

  const handleImport = async () => {
    if (!content.trim()) {
      setErrorMsg('Please paste statement text or click "Load Sample" to begin.');
      return;
    }

    setLoading(true);
    setPreviewTxs([]);
    setSuccessCount(null);
    setErrorMsg('');
    
    // Cycle reassuring messages
    const messages = [
      'Scanning bank ledger structures...',
      'Mapping merchants using Gemini 3.5-flash semantic context parser...',
      'Isolating weekend overspend intervals...',
      'Formulating potential budget leak candidates...',
    ];
    let msgIdx = 0;
    setLoaderMessage(messages[0]);
    
    const interval = setInterval(() => {
      msgIdx = (msgIdx + 1) % messages.length;
      setLoaderMessage(messages[msgIdx]);
    }, 1500);

    try {
      const res = await api.importStatement(content);
      clearInterval(interval);
      setPreviewTxs(res.transactions);
      setSuccessCount(res.count);
      onImportComplete(); // force refresh parent data
    } catch (err: any) {
      clearInterval(interval);
      setErrorMsg(err?.message || 'Ledger statement syntax invalid or parser failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* EXPLANATORY HEADER BANNER */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center gap-5 justify-between">
        <div className="max-w-2xl">
          <h2 className="text-sm font-semibold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400" /> Bank Statement processing engine
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed font-sans">
            Paste raw text records, upload a text logs summary, or copy e-statement CSV exports. 
            The system maps raw descriptions (e.g. UPI transactions to 'Zomato *', 'TCS SAL *') to clean merchants and smart categories using systemic rule chains or the Gemini AI engine.
          </p>
        </div>
        <button
          onClick={loadSample}
          disabled={loading}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 text-xs font-semibold rounded-lg shrink-0 cursor-pointer transition-colors"
        >
          Load Seed Statement CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* INPUT COLUMN */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide">Pasted statement text</h3>
            <span className="text-[10px] text-slate-500">Supported formats: CSV, PDF Copy-Paste, Text logs</span>
          </div>

          <div className="relative">
            <textarea
              className="w-full h-80 bg-slate-950 text-slate-200 p-4 rounded-xl border border-slate-850 focus:border-slate-700 outline-none placeholder-slate-700 font-mono text-xs resize-none"
              placeholder="DATE,PARTICULARS,AMOUNT,TYPE&#10;2026-06-01,SWIGGY CHARGES,340.00,DEBIT&#10;2026-06-02,TCS HDFC SALARY,120000.00,CREDIT..."
              value={content}
              disabled={loading}
              onChange={(e) => setContent(e.target.value)}
            />
            {!content && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4 opacity-30">
                <FileText className="w-12 h-12 text-slate-500 mb-2" />
                <span className="text-xs text-slate-500">Drag or Paste ledger copies here</span>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 rounded-lg text-xs font-sans">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => { setContent(''); setPreviewTxs([]); setSuccessCount(null); setErrorMsg(''); }}
              disabled={loading || !content}
              className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Clear Content
            </button>
            
            <button
              onClick={handleImport}
              disabled={loading}
              className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-910 font-bold text-xs rounded-lg cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Analyze & Import Ledger</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* PREVIEW STATUS COLUMN */}
        <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-wide mb-4">Normalized ledger output results</h3>

            {loading ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 rounded-xl border border-slate-850 border-dashed">
                <Loader2 className="w-10 h-10 animate-spin text-emerald-400 mb-4" />
                <h4 className="text-xs font-semibold text-slate-200 leading-snug">{loaderMessage}</h4>
                <p className="text-[10px] text-slate-500 mt-2 font-sans max-w-sm">
                  Normalizing date timestamps, reconciling merchant categories, and computing recurring subscription overlaps. Please hold tightly...
                </p>
              </div>
            ) : successCount !== null ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl flex items-center gap-3">
                  <CheckCircle className="w-8 h-8 text-emerald-400 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Reconciliation Successful!</h4>
                    <p className="text-[11px] text-emerald-400 mt-0.5">
                      Successfully reconciled and indexed <strong>{successCount} transaction logs</strong> directly into your portfolio store!
                    </p>
                  </div>
                </div>

                <div className="border border-slate-800 rounded-xl overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono">
                      <tr>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Merchant</th>
                        <th className="py-2 px-3">Category</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850 font-sans">
                      {previewTxs.slice(0, 10).map((tx, idx) => (
                        <tr key={idx} className="hover:bg-slate-850/10">
                          <td className="py-2 px-3 text-slate-400">{tx.date}</td>
                          <td className="py-2 px-3 font-medium text-slate-200">{tx.merchant}</td>
                          <td className="py-2 px-3">
                            <span className="bg-slate-800 px-1.5 py-0.5 rounded text-[9px] font-medium text-slate-300">
                              {tx.category}
                            </span>
                          </td>
                          <td className={`py-2 px-3 text-right font-semibold ${tx.type === 'debit' ? 'text-slate-300' : 'text-emerald-400'}`}>
                            {tx.type === 'debit' ? '-' : '+'}₹{tx.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                      {previewTxs.length > 5 && (
                        <tr>
                          <td colSpan={4} className="py-2 text-center text-slate-500 text-[10px]">
                            {previewTxs.length - 10} additional entries added successfully.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 rounded-xl border border-slate-850 border-dashed opacity-50">
                <Upload className="w-10 h-10 text-slate-600 mb-3" />
                <h4 className="text-xs font-semibold text-slate-400">Waiting for ledger inputs</h4>
                <p className="text-[10px] text-slate-500 mt-1 max-w-xs font-sans">
                  Once analytical files or text details are submitted, categorized results will render here for structural inspection.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-850 text-[10px] text-slate-400 flex items-center gap-1.5 p-2 bg-slate-905 rounded-lg">
            <Info className="w-3.5 h-3.5 text-blue-400" />
            <span>Note: System extracts raw date lines, checks and eliminates overlaps automatically.</span>
          </div>
        </div>

      </div>

    </div>
  );
}
