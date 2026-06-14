import React, { useState } from 'react';
import { Transaction, Category } from '../types';
import { api } from '../lib/api';
import { 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  CheckCircle2, 
  X, 
  Calendar, 
  Info,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Tag
} from 'lucide-react';

interface TransactionsTabProps {
  transactions: Transaction[];
  categories: Category[];
  onUpdate: () => void;
}

export default function TransactionsTab({ transactions, categories, onUpdate }: TransactionsTabProps) {
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'debit' | 'credit'>('all');

  // Manual Add Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newMerchant, setNewMerchant] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newType, setNewType] = useState<'debit' | 'credit'>('debit');
  const [newCategory, setNewCategory] = useState('Groceries');
  const [formErr, setFormErr] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Filtered transactions
  const filtered = transactions.filter(tx => {
    const matchesSearch = tx.merchant.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (tx.rawNarration && tx.rawNarration.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory ? tx.category === selectedCategory : true;
    const matchesType = selectedType === 'all' ? true : tx.type === selectedType;
    return matchesSearch && matchesCategory && matchesType;
  });

  // Paginated list
  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTransactions = filtered.slice(startIndex, startIndex + itemsPerPage);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr('');

    if (!newMerchant.trim() || !newAmount || parseFloat(newAmount) <= 0) {
      setFormErr('Provide a valid merchant name and positive amount numerical digits.');
      return;
    }

    try {
      await api.addTransaction({
        date: newDate,
        merchant: newMerchant,
        amount: parseFloat(newAmount),
        type: newType,
        category: newCategory,
        rawNarration: 'Logged manually in UI center'
      });
      
      // Cleanup
      setNewMerchant('');
      setNewAmount('');
      setShowAddForm(false);
      onUpdate();
    } catch (err: any) {
      setFormErr(err?.message || 'Failed to submit transaction.');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Do you really seek to purge this transaction line permanently? This action cannot be corrected.')) {
      try {
        await api.deleteTransaction(id);
        onUpdate();
      } catch (err: any) {
        alert(err?.message || 'Deletion failed.');
      }
    }
  };

  const handleCategoryEdit = async (id: string, nextCategory: string) => {
    try {
      await api.updateTransaction(id, { category: nextCategory });
      onUpdate();
    } catch (err: any) {
      alert(err?.message || 'Category adjustment failed.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. BUTTON CONTROLS BAR */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        
        {/* Filters Segment */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          
          {/* SEARCH */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search merchant/ledger..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="bg-slate-900 border border-slate-800 text-slate-200 pl-9 pr-4 py-2 text-xs rounded-xl focus:border-slate-750 outline-none w-56 placeholder-slate-600"
            />
          </div>

          {/* CATEGORIES SELECTION */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
              className="bg-slate-900 border border-slate-800 text-slate-400 py-2 pl-3 pr-8 text-xs rounded-xl focus:border-slate-750 outline-none cursor-pointer appearance-none"
            >
              <option value="">Categories (All)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <Filter className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-3 pointer-events-none" />
          </div>

          {/* CR / DR FILTER */}
          <div className="flex border border-slate-800 rounded-xl overflow-hidden text-xs">
            <button
              onClick={() => { setSelectedType('all'); setCurrentPage(1); }}
              className={`px-3 py-2 cursor-pointer ${selectedType === 'all' ? 'bg-slate-800 text-slate-100 font-medium' : 'bg-slate-900 text-slate-400'}`}
            >
              All
            </button>
            <button
              onClick={() => { setSelectedType('debit'); setCurrentPage(1); }}
              className={`px-3 py-2 cursor-pointer ${selectedType === 'debit' ? 'bg-red-950/40 text-red-300 font-medium' : 'bg-slate-900 text-slate-400'}`}
            >
              Debits
            </button>
            <button
              onClick={() => { setSelectedType('credit'); setCurrentPage(1); }}
              className={`px-3 py-2 cursor-pointer ${selectedType === 'credit' ? 'bg-emerald-950/40 text-emerald-300 font-medium' : 'bg-slate-900 text-slate-400'}`}
            >
              Credits
            </button>
          </div>

        </div>

        {/* Action Button */}
        <button
          onClick={() => { setShowAddForm(!showAddForm); setFormErr(''); }}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-lg text-xs flex items-center gap-1.5 shrink-0 transition-all cursor-pointer shadow-md"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Close panel' : 'Log transaction manually'}</span>
        </button>

      </div>

      {/* 2. OPTIONAL EXPANDABLE TRANSACTION CREATE FORM */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-xl animate-fade-in relative z-20">
          <h3 className="text-xs font-semibold text-slate-200 uppercase tracking-widest border-b border-slate-800 pb-2 mb-4">
            Manual Transaction Input Form
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Merchant */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Merchant / Source</label>
              <input
                type="text"
                required
                placeholder="Swiggy, Amazon Pay, TCS Credit"
                value={newMerchant}
                onChange={(e) => setNewMerchant(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 text-slate-100 rounded-lg p-2.5 text-xs outline-none focus:border-slate-700 placeholder-slate-700"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Amount (₹)</label>
              <input
                type="number"
                step="any"
                required
                placeholder="420"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 text-slate-100 rounded-lg p-2.5 text-xs outline-none focus:border-slate-700 placeholder-slate-700"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Reconciliation Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 text-slate-450 rounded-lg p-2.5 text-xs outline-none focus:border-slate-700 cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Date</label>
              <div className="relative">
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 text-slate-450 rounded-lg p-2.5 text-xs outline-none focus:border-slate-700"
                />
              </div>
            </div>

          </div>

          {/* CR / DR Toggle */}
          <div className="flex items-center gap-4 py-2">
            <span className="text-xs font-medium text-slate-400">Transaction Type:</span>
            <div className="flex gap-4">
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="tx-type"
                  checked={newType === 'debit'}
                  onChange={() => setNewType('debit')}
                  className="accent-red-500"
                />
                <span>Debit (Payment Outflow)</span>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="tx-type"
                  checked={newType === 'credit'}
                  onChange={() => setNewType('credit')}
                  className="accent-emerald-500"
                />
                <span>Credit (Salary / Deposit Inflow)</span>
              </label>
            </div>
          </div>

          {formErr && (
            <div className="p-3 bg-red-950/20 border border-red-500/20 text-red-400 text-xs rounded-lg">
              {formErr}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-850">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-lg text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
            >
              Submit Ledger Entry
            </button>
          </div>

        </form>
      )}

      {/* 3. PRIMARY LEDGER TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono tracking-wide text-[10px]">
              <tr>
                <th className="py-3 px-4">Ledger Date</th>
                <th className="py-3 px-4">Merchant Origin</th>
                <th className="py-3 px-4">Class Category</th>
                <th className="py-3 px-4 text-right">Ledger Amount</th>
                <th className="py-3 px-4 text-right">Record Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {paginatedTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-850/20 transition-colors">
                  
                  {/* Date */}
                  <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" /> {tx.date}
                    </span>
                  </td>

                  {/* Merchant & Original line */}
                  <td className="py-3.5 px-4 max-w-xs md:max-w-md">
                    <span className="font-semibold text-slate-200 block">{tx.merchant}</span>
                    {tx.rawNarration && (
                      <span className="text-[10px] text-slate-500 block mt-0.5 font-mono truncate" title={tx.rawNarration}>
                        {tx.rawNarration}
                      </span>
                    )}
                  </td>

                  {/* Category Selection Modifier */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="relative inline-flex items-center select-container">
                      <select
                        value={tx.category}
                        onChange={(e) => handleCategoryEdit(tx.id, e.target.value)}
                        className="bg-slate-850/60 hover:bg-slate-800 text-slate-300 py-1 pl-2.5 pr-6 text-[11px] rounded-lg border border-slate-800/80 focus:border-slate-700 outline-none cursor-pointer appearance-none"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <Tag className="w-2.5 h-2.5 text-slate-500 absolute right-1.5 pointer-events-none" />
                    </div>
                  </td>

                  {/* Amount with colored prefix indicator */}
                  <td className={`py-3.5 px-4 text-right font-mono font-bold text-sm whitespace-nowrap ${
                    tx.type === 'debit' ? 'text-slate-300' : 'text-emerald-400'
                  }`}>
                    {tx.type === 'debit' ? (
                      <span className="flex items-center justify-end gap-1 font-semibold text-slate-300">
                        <TrendingDown className="w-3.5 h-3.5 text-slate-500 shrink-0" /> -₹{tx.amount.toLocaleString()}
                      </span>
                    ) : (
                      <span className="flex items-center justify-end gap-1">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> +₹{tx.amount.toLocaleString()}
                      </span>
                    )}
                  </td>

                  {/* Action delete buttons */}
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleDelete(tx.id)}
                      className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors inline-block cursor-pointer"
                      title="Clear database record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>

                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No records found matching search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 4. PAGINATION INTERACTIVE CONTROLS */}
        <div className="bg-slate-950/40 p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing <strong className="text-slate-200">{filtered.length > 0 ? startIndex + 1 : 0}</strong> to{' '}
            <strong className="text-slate-200">
              {Math.min(startIndex + itemsPerPage, filtered.length)}
            </strong>{' '}
            of <strong className="text-slate-200">{filtered.length}</strong> records
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-slate-200 rounded-lg cursor-pointer disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium">Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-slate-200 rounded-lg cursor-pointer disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
