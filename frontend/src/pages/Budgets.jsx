import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../utils/currency';
import { Wallet, Pencil, Loader2, Calendar, Trash2, Plus } from 'lucide-react';
import BudgetProgress from '../components/BudgetProgress';
import Modal from '../components/Modal';

const Budgets = () => {
  const TOTAL_BUDGET_CATEGORY = '__TOTAL__';
  const { user } = useAuth();
  const currency = useCurrency();
  const { budgets, fetchBudgets, createBudget, setBudget, deleteBudget, loading } = useExpenses();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    return new Date().toISOString().substring(0, 7); // Default to current YYYY-MM
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('');
  const [limitAmount, setLimitAmount] = useState('');

  // Total budget editor (single overall limit)
  const [isTotalModalOpen, setIsTotalModalOpen] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [totalLimitAmount, setTotalLimitAmount] = useState('');
  const [totalModalMonth, setTotalModalMonth] = useState('');

  // Create form
  const [createCategory, setCreateCategory] = useState('');
  const [createAmount, setCreateAmount] = useState('');
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    fetchBudgets(selectedMonth);
  }, [selectedMonth]);

  const handleOpenSetModal = (category, currentLimit) => {
    setActiveCategory(category);
    setLimitAmount(currentLimit || '');
    setIsModalOpen(true);
  };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    setCreateError('');

    const normalizedCategory = String(createCategory || '').trim();
    const amountNum = parseFloat(createAmount);
    if (!normalizedCategory) return;
    if (Number.isNaN(amountNum) || amountNum < 0) {
      setCreateError('Please enter a valid budget amount (0 or more).');
      return;
    }

    // Client-side duplicate check for fast feedback
    if (budgets.some((b) => b.category === normalizedCategory)) {
      setCreateError('Budget for this category already exists for this month.');
      return;
    }

    const result = await createBudget(normalizedCategory, amountNum, selectedMonth);
    if (result === true) {
      setCreateAmount('');
      fetchBudgets(selectedMonth);
      return;
    }

    if (result?.status === 409) {
      setCreateError(result.message || 'Budget already exists for this category and month.');
    } else {
      setCreateError(result?.message || 'Failed to create budget. Please try again.');
    }
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (parseFloat(limitAmount) < 0) return;

    const success = await setBudget(activeCategory, parseFloat(limitAmount), selectedMonth);
    if (success) {
      setIsModalOpen(false);
      fetchBudgets(selectedMonth);
    }
  };

  const handleDeleteBudget = async (b) => {
    if (!b?.id) return;
    if (!window.confirm(`Delete budget for "${b.category}" (${selectedMonth})?`)) return;
    const success = await deleteBudget(b.id, selectedMonth);
    if (!success) {
      alert('Failed to delete budget. Please try again.');
    }
  };

  const openTotalBudgetEditor = () => {
    const existingTotal = budgets.find((b) => b.category === TOTAL_BUDGET_CATEGORY);
    setTotalLimitAmount(existingTotal ? String(existingTotal.limit ?? 0) : '');
    setTotalModalMonth(selectedMonth);
    setIsTotalModalOpen(true);
  };

  useEffect(() => {
    if (!isTotalModalOpen) return;
    if (totalModalMonth === selectedMonth) return;
    const existingTotal = budgets.find((b) => b.category === TOTAL_BUDGET_CATEGORY);
    setTotalLimitAmount(existingTotal ? String(existingTotal.limit ?? 0) : '');
    setTotalModalMonth(selectedMonth);
  }, [isTotalModalOpen, totalModalMonth, selectedMonth, budgets]);

  const handleSaveTotalBudget = async (e) => {
    e.preventDefault();
    if (bulkSaving) return;
    setBulkSaving(true);

    try {
      const num = totalLimitAmount === '' ? 0 : parseFloat(totalLimitAmount);
      const safe = Number.isNaN(num) || num < 0 ? 0 : num;
      await setBudget(TOTAL_BUDGET_CATEGORY, safe, selectedMonth);
      setIsTotalModalOpen(false);
      fetchBudgets(selectedMonth);
    } finally {
      setBulkSaving(false);
    }
  };

  // Calculate overall budgeted vs spent
  const totalBudgetRow = budgets.find((b) => b.category === TOTAL_BUDGET_CATEGORY);
  const totalBudgeted = totalBudgetRow ? totalBudgetRow.limit : budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpent = totalBudgetRow ? totalBudgetRow.spent : budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = totalBudgeted - totalSpent;
  const visibleBudgets = budgets.filter((b) => b.category !== TOTAL_BUDGET_CATEGORY);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Budget Management</h1>
          <p className="page-subtitle">Establish monthly limits per category and track your pacing.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Calendar size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            type="month"
            className="form-input"
            style={{ width: '170px', padding: '0.5rem' }}
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Create Budget Form */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h3 className="card-title">Create a Budget</h3>
        <p style={{ color: 'var(--text-muted)', marginTop: '-0.25rem', marginBottom: '1rem' }}>
          Add a budget for a category. A budget box will appear after creating it.
        </p>

        {createError && (
          <div className="error-banner" style={{ marginBottom: '1rem' }}>
            <span>{createError}</span>
          </div>
        )}

        <form onSubmit={handleCreateBudget} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr auto', gap: '0.75rem' }}>
          <div>
            <input
              className="form-input no-datalist-arrow"
              list="budget-category-suggestions"
              value={createCategory}
              onChange={(e) => setCreateCategory(e.target.value)}
              placeholder="Type a category (e.g. Food)"
              required
            />
            <datalist id="budget-category-suggestions">
              {(user?.categories || []).map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <input
            type="number"
            step="1"
            min="0"
            className="form-input"
            placeholder={`Budget amount (${currency})`}
            value={createAmount}
            onChange={(e) => setCreateAmount(e.target.value)}
            required
          />

          <button type="submit" className="btn btn-primary" style={{ paddingInline: '1rem', whiteSpace: 'nowrap' }}>
            <Plus size={16} /> Add Budget
          </button>
        </form>
      </div>

      {/* Monthly Budget Summary */}
      <div className="metrics-grid">
        <div className="card metric-card balance">
          <div className="metric-icon-wrapper" style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent)' }}>
            <Wallet size={24} />
          </div>
          <div>
            <div className="form-label" style={{ marginBottom: 0 }}>Total Monthly Budget</div>
            <div className="metric-value">{currency}{totalBudgeted.toFixed(2)}</div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={openTotalBudgetEditor}
            style={{ marginLeft: 'auto', padding: '0.55rem', width: 44, height: 44 }}
            title="Edit total monthly budget"
            aria-label="Edit total monthly budget"
          >
            <Pencil size={16} />
          </button>
        </div>

        <div className="card metric-card expense">
          <div className="metric-icon-wrapper">
            <Wallet size={24} style={{ color: 'var(--error)' }} />
          </div>
          <div>
            <div className="form-label" style={{ marginBottom: 0 }}>Total Budgeted Spending</div>
            <div className="metric-value">{currency}{totalSpent.toFixed(2)}</div>
          </div>
        </div>

        <div className="card metric-card balance" style={{ borderLeft: `3px solid ${totalRemaining >= 0 ? 'var(--success)' : 'var(--error)'}` }}>
          <div className="metric-icon-wrapper" style={{ backgroundColor: totalRemaining >= 0 ? 'var(--success-light)' : 'var(--error-light)', color: totalRemaining >= 0 ? 'var(--success)' : 'var(--error)' }}>
            <Wallet size={24} />
          </div>
          <div>
            <div className="form-label" style={{ marginBottom: 0 }}>Remaining Overall Budget</div>
            <div className="metric-value" style={{ color: totalRemaining >= 0 ? 'var(--success)' : 'var(--error)' }}>
              {totalRemaining < 0 ? '-' : ''}{currency}{Math.abs(totalRemaining).toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1.5rem' }}>Category Limits for {selectedMonth}</h3>
        
        {loading ? (
          <div className="empty-state">
            <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
            <span>Updating budgets...</span>
          </div>
        ) : visibleBudgets.length === 0 ? (
          <div className="empty-state">
            <span>No budgets created yet for this month. Use the form above to add one.</span>
          </div>
        ) : (
          <div className="budgets-grid">
            {visibleBudgets.map((b) => (
              <div 
                key={b.category} 
                className="card" 
                style={{ 
                  backgroundColor: 'var(--bg-primary)', 
                  border: b.exceeded ? '1px solid var(--error)' : '1px solid var(--border-color)',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem'
                }}
              >
                <BudgetProgress 
                  spent={b.spent} 
                  limit={b.limit} 
                  category={b.category} 
                  currency={currency} 
                />
                
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button 
                    className="btn btn-secondary" 
                    style={{ flex: 1, fontSize: '0.85rem', padding: '0.5rem' }}
                    onClick={() => handleOpenSetModal(b.category, b.limit)}
                  >
                    <Pencil size={14} /> Adjust Budget
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: 46, padding: '0.5rem', border: 'none', color: 'var(--error)' }}
                    onClick={() => handleDeleteBudget(b)}
                    title="Delete budget"
                    aria-label="Delete budget"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Set Budget Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={`Set Budget Limit`}>
        <form onSubmit={handleSaveBudget}>
          <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>
            Setting budget for: <strong style={{ color: 'var(--accent)' }}>{activeCategory}</strong> in month <strong>{selectedMonth}</strong>.
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">Monthly Limit ({currency})</label>
            <input
              type="number"
              step="1"
              className="form-input"
              placeholder="0.00"
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              required
              min="0"
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Set to 0 to remove or disable limit for this category.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Save Budget
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Total Monthly Budget (bulk per-category) */}
      <Modal
        isOpen={isTotalModalOpen}
        onClose={() => setIsTotalModalOpen(false)}
        title="Set Total Monthly Budget"
      >
        <form onSubmit={handleSaveTotalBudget}>
          <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ fontWeight: 600 }}>Month</div>
              <input
                type="month"
                className="form-input"
                style={{ width: 170, padding: '0.5rem' }}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.25rem' }}>
            <label className="form-label">Total Budget ({currency})</label>
            <input
              type="number"
              min="0"
              step="1"
              className="form-input"
              placeholder="0"
              value={totalLimitAmount}
              onChange={(e) => setTotalLimitAmount(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              This sets the overall budget for the month. Category budgets (if any) are separate.
            </span>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsTotalModalOpen(false)} disabled={bulkSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={bulkSaving}>
              {bulkSaving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Budgets;
