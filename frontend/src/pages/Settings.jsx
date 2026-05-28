import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { normalizeCurrency } from '../utils/currency';
import { 
  User, 
  Trash2, 
  Plus, 
  ToggleLeft, 
  ToggleRight, 
  Loader2, 
  ListPlus, 
  Repeat,
  DollarSign
} from 'lucide-react';
import Modal from '../components/Modal';

const Settings = () => {
  const { user, updateProfile, profileUpdating } = useAuth();
  const { 
    recurring, 
    fetchRecurring, 
    addRecurring, 
    toggleRecurringActive, 
    deleteRecurring,
    loading 
  } = useExpenses();

  const [activeTab, setActiveTab] = useState('profile');
  const MAX_SUGGESTIONS = 6;

  // Profile forms
  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || '$');
  const [newCategory, setNewCategory] = useState('');
  const [categories, setCategories] = useState(user?.categories || []);
  const [newIncomeSource, setNewIncomeSource] = useState('');
  const [incomeSources, setIncomeSources] = useState(user?.incomeSources || []);

  const [profileSaving, setProfileSaving] = useState(false);

  // Recurring form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recType, setRecType] = useState('expense');
  const [recAmount, setRecAmount] = useState('');
  const [recCategory, setRecCategory] = useState('');
  const [recDescription, setRecDescription] = useState('');
  const [recFrequency, setRecFrequency] = useState('monthly');
  const [recStartDate, setRecStartDate] = useState('');

  useEffect(() => {
    if (activeTab === 'recurring') {
      fetchRecurring();
    }
  }, [activeTab]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setCurrency(user.currency ?? '$');
      setCategories(user.categories || []);
      setIncomeSources(user.incomeSources || []);
      setRecCategory(user.categories?.[0] || '');
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);

    const normalizedCurrency = normalizeCurrency(currency);
    const result = await updateProfile({
      name,
      currency: normalizedCurrency,
      categories: categories.slice(0, MAX_SUGGESTIONS),
      incomeSources: incomeSources.slice(0, MAX_SUGGESTIONS)
    });
    setProfileSaving(false);

    if (result?.ok) {
      setCurrency(normalizeCurrency(result.user.currency ?? normalizedCurrency));
      alert('Profile updated successfully!');
    } else {
      alert(result?.message || 'Failed to update profile. Please try again.');
    }
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (categories.length >= MAX_SUGGESTIONS) {
      alert(`You can add at most ${MAX_SUGGESTIONS} categories.`);
      return;
    }
    if (!newCategory || categories.includes(newCategory.trim())) return;
    
    const updated = [...categories, newCategory.trim()];
    setCategories(updated);
    setNewCategory('');
    updateProfile({ categories: updated.slice(0, MAX_SUGGESTIONS) });
  };

  const handleDeleteCategory = (cat) => {
    if (categories.length <= 1) {
      alert('You must have at least one category.');
      return;
    }
    const updated = categories.filter(c => c !== cat);
    setCategories(updated);
    updateProfile({ categories: updated.slice(0, MAX_SUGGESTIONS) });
  };

  const handleAddIncomeSource = (e) => {
    e.preventDefault();
    if (incomeSources.length >= MAX_SUGGESTIONS) {
      alert(`You can add at most ${MAX_SUGGESTIONS} income sources.`);
      return;
    }
    const normalized = newIncomeSource.trim();
    if (!normalized || incomeSources.includes(normalized)) return;
    const updated = [...incomeSources, normalized];
    setIncomeSources(updated);
    setNewIncomeSource('');
    updateProfile({ incomeSources: updated.slice(0, MAX_SUGGESTIONS) });
  };

  const handleDeleteIncomeSource = (src) => {
    if (incomeSources.length <= 1) {
      alert('You must have at least one income source.');
      return;
    }
    const updated = incomeSources.filter((s) => s !== src);
    setIncomeSources(updated);
    updateProfile({ incomeSources: updated.slice(0, MAX_SUGGESTIONS) });
  };

  // Recurring transactions actions
  const openRecurringModal = () => {
    setRecAmount('');
    setRecCategory('');
    setRecDescription('');
    setRecFrequency('monthly');
    setRecStartDate(new Date().toISOString().substring(0, 10));
    setIsModalOpen(true);
  };

  const handleAddRecurringSubmit = async (e) => {
    e.preventDefault();
    const normalizedCategory = recCategory.trim();
    if (!recAmount || parseFloat(recAmount) <= 0 || !normalizedCategory) return;

    const success = await addRecurring({
      type: recType,
      amount: parseFloat(recAmount),
      category: normalizedCategory,
      description: recDescription,
      frequency: recFrequency,
      startDate: recStartDate
    });

    if (success) {
      setIsModalOpen(false);
      fetchRecurring();
    }
  };

  const handleToggleActive = async (id) => {
    await toggleRecurringActive(id);
    fetchRecurring();
  };

  const handleDeleteRecurring = async (id) => {
    if (window.confirm('Delete this recurring transaction template?')) {
      await deleteRecurring(id);
      fetchRecurring();
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Configuration & Settings</h1>
          <p className="page-subtitle">Configure user preferences, spending categories, and bill cycles.</p>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="tab-group">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <User size={16} /> Profile & Categories
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'recurring' ? 'active' : ''}`}
          onClick={() => setActiveTab('recurring')}
        >
          <Repeat size={16} /> Recurring Schedules
        </button>
      </div>

      {/* Profile & Custom Categories Tab */}
      {activeTab === 'profile' && (
        <div className="dashboard-grid">
          
          {/* Profile Card */}
          <div className="card">
            <h3 className="card-title">User Account Info</h3>
            <form onSubmit={handleSaveProfile} style={{ marginTop: '1.25rem' }}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={user?.email || ''}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email address cannot be modified.</span>
              </div>

              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label className="form-label">Default Currency Symbol</label>
                <select
                  className="form-select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  required
                >
                  <option value="$">USD ($)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                  <option value="¥">JPY (¥)</option>
                  <option value="₹">INR (₹)</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={profileSaving || profileUpdating}>
                {(profileSaving || profileUpdating) ? <Loader2 size={16} className="animate-spin" /> : 'Save Profile Settings'}
              </button>
            </form>
          </div>

          {/* Sources Manager (Expense + Income) */}
          <div className="card sources-card">
            <h3 className="card-title">Manage Expense and Income Sources</h3>
            <p className="sources-subtitle">
              Keep up to {MAX_SUGGESTIONS} suggestions each for expenses and income.
            </p>

            <div className="sources-grid">
              {/* Expense categories */}
              <div className="sources-column">
                <div className="sources-column-title">Expenses</div>

                <form onSubmit={handleAddCategory} className="sources-add-form">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="New Expense Category (e.g. Rent)"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    maxLength={20}
                  />
                  <button type="submit" className="btn btn-primary sources-add-btn" aria-label="Add expense category">
                    <Plus size={18} />
                  </button>
                </form>

                <div className="sources-list">
                  {categories.map((cat) => (
                    <div key={cat} className="sources-item">
                      <span className="sources-item-label">{cat}</span>
                      <button
                        type="button"
                        className="sources-delete-btn"
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Delete ${cat}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Income sources */}
              <div className="sources-column">
                <div className="sources-column-title">Income</div>

                <form onSubmit={handleAddIncomeSource} className="sources-add-form">
                  <input
                    type="text"
                    className="form-input"
                    placeholder="New Income Source (e.g. Business)"
                    value={newIncomeSource}
                    onChange={(e) => setNewIncomeSource(e.target.value)}
                    maxLength={30}
                  />
                  <button type="submit" className="btn btn-primary sources-add-btn" aria-label="Add income source">
                    <Plus size={18} />
                  </button>
                </form>

                <div className="sources-list">
                  {incomeSources.map((src) => (
                    <div key={src} className="sources-item">
                      <span className="sources-item-label">{src}</span>
                      <button
                        type="button"
                        className="sources-delete-btn"
                        onClick={() => handleDeleteIncomeSource(src)}
                        aria-label={`Delete ${src}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recurring Schedules Tab */}
      {activeTab === 'recurring' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 className="card-title" style={{ marginBottom: 0 }}>Recurring Transaction Templates</h3>
            <button className="btn btn-primary" onClick={openRecurringModal}>
              <Plus size={16} /> Set Up Schedule
            </button>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Configure daily, weekly, or monthly templates that automatically duplicate into your ledger ledger log.
          </p>

          {loading ? (
            <div className="empty-state">
              <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
              <span>Fetching recurring cycles...</span>
            </div>
          ) : recurring.length === 0 ? (
            <div className="empty-state">
              <span>No recurring transaction schedules set up yet. Add one to automate bills or salary!</span>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Details</th>
                    <th>Category</th>
                    <th>Frequency</th>
                    <th>Next Due</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recurring.map((rec) => (
                    <tr key={rec._id}>
                      <td>
                        <span className={`badge badge-${rec.type}`} style={{ fontWeight: 700 }}>
                          {rec.type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{rec.description || 'Recurring Item'}</td>
                      <td>{rec.category}</td>
                      <td style={{ textTransform: 'capitalize' }}>{rec.frequency}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {new Date(rec.nextDueDate).toLocaleDateString()}
                      </td>
                      <td>
                        <button 
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: rec.isActive ? 'var(--success)' : 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
                          onClick={() => handleToggleActive(rec._id)}
                          title={rec.isActive ? 'Click to Deactivate' : 'Click to Activate'}
                        >
                          {rec.isActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                        </button>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-secondary" style={{ padding: '0.4rem', border: 'none', color: 'var(--error)' }} onClick={() => handleDeleteRecurring(rec._id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Set Up Recurring Transaction Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Set Up Recurring Schedule">
        <form onSubmit={handleAddRecurringSubmit}>
          <div className="form-group">
            <label className="form-label">Type</label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input type="radio" name="recType" value="expense" checked={recType === 'expense'} onChange={() => setRecType('expense')} />
                Expense
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input type="radio" name="recType" value="income" checked={recType === 'income'} onChange={() => setRecType('income')} />
                Income
              </label>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Amount ({currency})</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              placeholder="0.00"
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Rent, Salary, Utilities"
              value={recCategory}
              onChange={(e) => setRecCategory(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Frequency</label>
            <select
              className="form-select"
              value={recFrequency}
              onChange={(e) => setRecFrequency(e.target.value)}
              required
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={recStartDate}
              onChange={(e) => setRecStartDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label">Description / Label</label>
            <input
              type="text"
              className="form-input"
              placeholder="Rent, Netflix Subscription..."
              value={recDescription}
              onChange={(e) => setRecDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              Automate Schedule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Settings;
