import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../utils/currency';
import { Plus, Edit2, Trash2, Search, Filter, Loader2 } from 'lucide-react';
import Modal from '../components/Modal';

const Income = () => {
  const { user } = useAuth();
  const currency = useCurrency();
  const { 
    incomes, 
    fetchIncomes, 
    addIncome, 
    updateIncome, 
    deleteIncome, 
    loading 
  } = useExpenses();

  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentIncome, setCurrentIncome] = useState(null);

  // Form states
  const [amount, setAmount] = useState('');
  const [formSource, setFormSource] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState('none');
  const [showSourceSuggestions, setShowSourceSuggestions] = useState(false);

  useEffect(() => {
    handleFilterSubmit();
  }, [source, sortBy]);

  const handleFilterSubmit = (e) => {
    if (e) e.preventDefault();
    fetchIncomes({
      search,
      source,
      sortBy,
      startDate,
      endDate
    });
  };

  const handleClearFilters = () => {
    setSearch('');
    setSource('');
    setSortBy('date_desc');
    setStartDate('');
    setEndDate('');
    fetchIncomes({ sortBy: 'date_desc' });
  };

  const openAddModal = () => {
    setAmount('');
    setFormSource('');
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

  const openEditModal = (income) => {
    setCurrentIncome(income);
    setAmount(income.amount);
    setFormSource(income.source);
    setDate(new Date(income.date).toISOString().substring(0, 10));
    setDescription(income.description || '');
    const recurring = income.isRecurring || false;
    setIsRecurring(recurring);
    setRecurrenceFrequency(
      recurring && income.recurrenceFrequency === 'none' ? 'monthly' : (income.recurrenceFrequency || 'none')
    );
    setIsEditModalOpen(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) return;
    if (!formSource || !formSource.trim()) return;

    const success = await addIncome({
      amount: parseFloat(amount),
      source: formSource.trim(),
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
    if (!amount || parseFloat(amount) <= 0 || !currentIncome) return;
    if (!formSource || !formSource.trim()) return;

    const success = await updateIncome(currentIncome._id, {
      amount: parseFloat(amount),
      source: formSource.trim(),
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
    if (window.confirm('Are you sure you want to delete this income record?')) {
      const success = await deleteIncome(id);
      if (success) {
        handleFilterSubmit();
      }
    }
  };


  // Extract all unique sources from user incomes to make filter select
  const uniqueSources = Array.from(
    new Set(
      incomes
        .map((inc) => (inc.source || '').trim())
        .filter(Boolean)
    )
  );
  const sourceSuggestions = (user?.incomeSources || []).slice(0, 6);
  const filteredSourceSuggestions = sourceSuggestions.filter((src) => {
    const q = String(formSource || '').trim().toLowerCase();
    if (!q) return true;
    return String(src).toLowerCase().includes(q);
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Income Management</h1>
          <p className="page-subtitle">Track, filter, and modify your monthly income streams.</p>
        </div>
        <button className="btn btn-primary" style={{ backgroundImage: 'linear-gradient(135deg, var(--success) 0%, hsl(160, 80%, 40%) 100%)', boxShadow: 'var(--success-glow)' }} onClick={openAddModal}>
          <Plus size={16} /> Add Income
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
            <label className="form-label">Source</label>
            <select 
              className="form-select" 
              value={source} 
              onChange={(e) => setSource(e.target.value)}
            >
              <option value="">All Sources</option>
              {uniqueSources.map((src) => (
                <option key={src} value={src}>
                  {src}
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

      {/* Income Table Card */}
      <div className="card">
        {loading ? (
          <div className="empty-state">
            <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
            <span>Fetching income...</span>
          </div>
        ) : incomes.length === 0 ? (
          <div className="empty-state">
            <span>No income records found. Add some deposits to grow your balance!</span>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Source</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incomes.map((inc) => (
                  <tr key={inc._id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{inc.description || 'Income'}</span>
                        {inc.isRecurring && inc.recurrenceFrequency && inc.recurrenceFrequency !== 'none' && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--success)', fontWeight: 600 }}>
                            Recurring ({inc.recurrenceFrequency})
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-income">{inc.source}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(inc.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                      +{currency}{inc.amount.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', border: 'none' }} onClick={() => openEditModal(inc)}>
                          <Edit2 size={14} />
                        </button>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', border: 'none', color: 'var(--error)' }} onClick={() => handleDelete(inc._id)}>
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

      {/* Add Income Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add New Income">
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
            <label className="form-label">Source</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Salary, Freelance, Business..."
                value={formSource}
                onChange={(e) => setFormSource(e.target.value)}
                onFocus={() => setShowSourceSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSourceSuggestions(false), 120)}
                required
              />
              {showSourceSuggestions && filteredSourceSuggestions.length > 0 && (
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
                  {filteredSourceSuggestions.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFormSource(src);
                        setShowSourceSuggestions(false);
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
                      {src}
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
              placeholder="Monthly base salary payout..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="incomeIsRecurring"
              checked={isRecurring}
              onChange={(e) => handleRecurringChange(e.target.checked)}
              style={{ cursor: 'pointer', width: '16px', height: '16px' }}
            />
            <label htmlFor="incomeIsRecurring" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
              Is this a recurring deposit?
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
            <button type="submit" className="btn btn-primary" style={{ flex: 1, backgroundImage: 'linear-gradient(135deg, var(--success) 0%, hsl(160, 80%, 40%) 100%)', boxShadow: 'var(--success-glow)' }}>
              Save Income
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Income Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Income">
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
            <label className="form-label">Source</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Salary, Freelance, Business..."
                value={formSource}
                onChange={(e) => setFormSource(e.target.value)}
                onFocus={() => setShowSourceSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSourceSuggestions(false), 120)}
                required
              />
              {showSourceSuggestions && filteredSourceSuggestions.length > 0 && (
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
                  {filteredSourceSuggestions.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFormSource(src);
                        setShowSourceSuggestions(false);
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
                      {src}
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
              placeholder="Freelance web development..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="editIncomeIsRecurring"
              checked={isRecurring}
              onChange={(e) => handleRecurringChange(e.target.checked)}
              style={{ cursor: 'pointer', width: '16px', height: '16px' }}
            />
            <label htmlFor="editIncomeIsRecurring" className="form-label" style={{ marginBottom: 0, cursor: 'pointer' }}>
              Is this a recurring deposit?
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
            <button type="submit" className="btn btn-primary" style={{ flex: 1, backgroundImage: 'linear-gradient(135deg, var(--success) 0%, hsl(160, 80%, 40%) 100%)', boxShadow: 'var(--success-glow)' }}>
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Income;
