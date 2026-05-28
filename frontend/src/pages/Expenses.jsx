import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../utils/currency';
import { Plus, Edit2, Trash2, Search, Filter, Loader2, Calendar } from 'lucide-react';
import Modal from '../components/Modal';

const Expenses = () => {
  const { user } = useAuth();
  const currency = useCurrency();
  const { 
    expenses, 
    fetchExpenses, 
    addExpense, 
    updateExpense, 
    deleteExpense, 
    loading 
  } = useExpenses();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentExpense, setCurrentExpense] = useState(null);

  // Form states
  const [amount, setAmount] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState('none');
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const allCategories = Array.from(
    new Set(expenses.map((exp) => (exp.category || '').trim()).filter(Boolean))
  );
  const categorySuggestions = (user?.categories || []).slice(0, 6);
  const filteredCategorySuggestions = categorySuggestions.filter((cat) => {
    const q = String(formCategory || '').trim().toLowerCase();
    if (!q) return true;
    return String(cat).toLowerCase().includes(q);
  });

  useEffect(() => {
    handleFilterSubmit();
  }, [category, sortBy]);

  const handleFilterSubmit = (e) => {
    if (e) e.preventDefault();
    fetchExpenses({
      search,
      category,
      sortBy,
      startDate,
      endDate
    });
  };

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setSortBy('date_desc');
    setStartDate('');
    setEndDate('');
    fetchExpenses({ sortBy: 'date_desc' });
  };

  const openAddModal = () => {
    setAmount('');
    setFormCategory('');
    setDate(new Date().toISOString().substring(0, 10));
    setDescription('');
    setIsRecurring(false);
    setRecurrenceFrequency('none');
    setIsAddModalOpen(true);
  };

  const handleRecurringChange = (checked) => {
    setIsRecurring(checked);
    if (checked && recurrenceFrequency === 'none') {
      setRecurrenceFrequency('monthly');
    }
    if (!checked) {
      setRecurrenceFrequency('none');
    }
  };

  const openEditModal = (expense) => {
    setCurrentExpense(expense);
    setAmount(expense.amount);
    setFormCategory(expense.category);
    setDate(new Date(expense.date).toISOString().substring(0, 10));
    setDescription(expense.description || '');
    const recurring = expense.isRecurring || false;
    setIsRecurring(recurring);
    setRecurrenceFrequency(
      recurring && expense.recurrenceFrequency === 'none' ? 'monthly' : (expense.recurrenceFrequency || 'none')
    );
    setIsEditModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const normalizedCategory = formCategory.trim();
    if (!amount || parseFloat(amount) <= 0 || !normalizedCategory) return;

    const success = await addExpense({
      amount: parseFloat(amount),
      category: normalizedCategory,
      date,
      description,
      isRecurring,
      recurrenceFrequency: isRecurring ? recurrenceFrequency : 'none'
    });

    if (success) {
      setIsAddModalOpen(false);
      handleFilterSubmit();
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const normalizedCategory = formCategory.trim();
    if (!amount || parseFloat(amount) <= 0 || !currentExpense || !normalizedCategory) return;

    const success = await updateExpense(currentExpense._id, {
      amount: parseFloat(amount),
      category: normalizedCategory,
      date,
      description,
      isRecurring,
      recurrenceFrequency: isRecurring ? recurrenceFrequency : 'none'
    });

    if (success) {
      setIsEditModalOpen(false);
      handleFilterSubmit();
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      const success = await deleteExpense(id);
      if (success) {
        handleFilterSubmit();
      }
    }
  };


  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expense Management</h1>
          <p className="page-subtitle">Track, filter, and modify your monthly expenditures.</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {/* Filter Card */}
      <div className="card filter-panel">
        <form onSubmit={handleFilterSubmit} className="filter-grid">
          
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Search Description</label>
            <div className="input-icon-wrap">
              <Search size={16} className="input-icon" />
              <input
                type="text"
                className="form-input"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Sort By</label>
            <select 
              className="form-select" 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Start Date</label>
            <input 
              type="date" 
              className="form-input" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)} 
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">End Date</label>
            <input 
              type="date" 
              className="form-input" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)} 
            />
          </div>

          <div className="filter-actions">
            <button type="submit" className="btn btn-secondary" style={{ flex: 1 }}>
              <Filter size={14} /> Filter
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleClearFilters} style={{ flex: 1 }}>
              Clear
            </button>
          </div>
        </form>
      </div>

      {/* Expenses Table Card */}
      <div className="card">
        {loading ? (
          <div className="empty-state">
            <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
            <span>Fetching expenses...</span>
          </div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">
            <span>No expenses found matching the criteria. Add one to start tracking!</span>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <tr key={exp._id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{exp.description || 'Expense'}</span>
                        {exp.isRecurring && exp.recurrenceFrequency && exp.recurrenceFrequency !== 'none' && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 600 }}>
                            Recurring ({exp.recurrenceFrequency})
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-expense">{exp.category}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(exp.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--error)' }}>
                      -{currency}{exp.amount.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', border: 'none' }} onClick={() => openEditModal(exp)}>
                          <Edit2 size={14} />
                        </button>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', border: 'none', color: 'var(--error)' }} onClick={() => handleDelete(exp._id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add New Expense">
        <form onSubmit={handleAddSubmit}>
          <div className="form-group">
            <label className="form-label">Amount ({currency})</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Groceries, Rent, Travel"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                onFocus={() => setShowCategorySuggestions(true)}
                onBlur={() => setTimeout(() => setShowCategorySuggestions(false), 120)}
                required
              />
              {showCategorySuggestions && filteredCategorySuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-lg)'
                  }}
                >
                  {filteredCategorySuggestions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFormCategory(cat);
                        setShowCategorySuggestions(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '0.6rem 0.75rem',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-primary)',
                        cursor: 'pointer'
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              type="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Notes</label>
            <textarea
              className="form-input"
              rows="3"
              placeholder="Lunch at cafe..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="isRecurring"
              checked={isRecurring}
              onChange={(e) => handleRecurringChange(e.target.checked)}
              style={{ cursor: 'pointer', width: '16px', height: '16px' }}
            />
            <label htmlFor="isRecurring" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
              Is this a recurring expense?
            </label>
          </div>

          {isRecurring && (
            <div className="form-group animate-slide-up">
              <label className="form-label">Frequency</label>
              <select
                className="form-select"
                value={recurrenceFrequency}
                onChange={(e) => setRecurrenceFrequency(e.target.value)}
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Expense Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Expense">
        <form onSubmit={handleEditSubmit}>
          <div className="form-group">
            <label className="form-label">Amount ({currency})</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Groceries, Rent, Travel"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                onFocus={() => setShowCategorySuggestions(true)}
                onBlur={() => setTimeout(() => setShowCategorySuggestions(false), 120)}
                required
              />
              {showCategorySuggestions && filteredCategorySuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    background: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-lg)'
                  }}
                >
                  {filteredCategorySuggestions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFormCategory(cat);
                        setShowCategorySuggestions(false);
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '0.6rem 0.75rem',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-primary)',
                        cursor: 'pointer'
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              type="date"
              className="form-input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description / Notes</label>
            <textarea
              className="form-input"
              rows="3"
              placeholder="Lunch at cafe..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="editIsRecurring"
              checked={isRecurring}
              onChange={(e) => handleRecurringChange(e.target.checked)}
              style={{ cursor: 'pointer', width: '16px', height: '16px' }}
            />
            <label htmlFor="editIsRecurring" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
              Is this a recurring expense?
            </label>
          </div>

          {isRecurring && (
            <div className="form-group animate-slide-up">
              <label className="form-label">Frequency</label>
              <select
                className="form-select"
                value={recurrenceFrequency}
                onChange={(e) => setRecurrenceFrequency(e.target.value)}
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Expenses;
