import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../utils/currency';
import api from '../utils/api';
import { FileText, Download, Calendar, Filter, Loader2, RefreshCw } from 'lucide-react';

const Reports = () => {
  const { user } = useAuth();
  const currency = useCurrency();
  const [startDate, setStartDate] = useState(() => {
    // Default to start of current month
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().substring(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().substring(0, 10);
  });

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/timeline', {
        params: { startDate, endDate }
      });
      setReportData(res.data);
    } catch (err) {
      console.error('Error fetching report details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReport();
  };

  const handleExportCSV = () => {
    if (!reportData || reportData.transactions.length === 0) return;

    // Header row
    const headers = ['Date', 'Type', 'Category/Source', 'Description', 'Amount'];
    
    // Data rows
    const rows = reportData.transactions.map(tx => [
      new Date(tx.date).toLocaleDateString(),
      tx.type.toUpperCase(),
      tx.category,
      `"${(tx.description || '').replace(/"/g, '""')}"`, // escape quotes
      tx.amount
    ]);

    // Combine
    const csvContent = 'data:text/csv;charset=utf-8,' 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    // Create download trigger
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `FinFlow_Report_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link); // Required for FF
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Reports</h1>
          <p className="page-subtitle">Generate custom date range statements and export ledger spreadsheets.</p>
        </div>
        {reportData && reportData.transactions.length > 0 && (
          <button className="btn btn-primary" onClick={handleExportCSV}>
            <Download size={16} /> Export to CSV
          </button>
        )}
      </div>

      {/* Date Range Selection Card */}
      <div className="card filter-panel">
        <form onSubmit={handleFilterSubmit} className="filter-grid">
          <div className="form-group" style={{ marginBottom: 0, minWidth: '180px' }}>
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: '180px' }}>
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary filter-actions" disabled={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Generate Statement
          </button>
        </form>
      </div>

      {loading ? (
        <div className="empty-state">
          <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent)' }} />
          <span>Generating financial report...</span>
        </div>
      ) : !reportData ? (
        <div className="empty-state">
          <span>Choose a date range above and click Generate Statement.</span>
        </div>
      ) : (
        <>
          {/* Summary Row */}
          <div className="metrics-grid">
            <div className="card metric-card income">
              <div className="metric-icon-wrapper">
                <FileText size={24} />
              </div>
              <div>
                <div className="form-label" style={{ marginBottom: 0 }}>Total Income Received</div>
                <div className="metric-value">{currency}{reportData.summary.totalIncome.toFixed(2)}</div>
              </div>
            </div>

            <div className="card metric-card expense">
              <div className="metric-icon-wrapper">
                <FileText size={24} />
              </div>
              <div>
                <div className="form-label" style={{ marginBottom: 0 }}>Total Expense Spent</div>
                <div className="metric-value">{currency}{reportData.summary.totalExpenses.toFixed(2)}</div>
              </div>
            </div>

            <div className="card metric-card balance" style={{ borderLeft: `3px solid ${reportData.summary.netSavings >= 0 ? 'var(--success)' : 'var(--error)'}` }}>
              <div className="metric-icon-wrapper" style={{ backgroundColor: reportData.summary.netSavings >= 0 ? 'var(--success-light)' : 'var(--error-light)', color: reportData.summary.netSavings >= 0 ? 'var(--success)' : 'var(--error)' }}>
                <FileText size={24} />
              </div>
              <div>
                <div className="form-label" style={{ marginBottom: 0 }}>Net Savings Pacing</div>
                <div className="metric-value" style={{ color: reportData.summary.netSavings >= 0 ? 'var(--success)' : 'var(--error)' }}>
                  {reportData.summary.netSavings < 0 ? '-' : ''}{currency}{Math.abs(reportData.summary.netSavings).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-grid">
            {/* Category distribution report */}
            <div className="card">
              <h3 className="card-title">Expense Categories Contribution</h3>
              {reportData.categoryDistribution.length === 0 ? (
                <div className="empty-state">
                  <span>No expense categories captured.</span>
                </div>
              ) : (
                <div className="table-wrapper" style={{ border: 'none' }}>
                  <table className="custom-table" style={{ background: 'transparent' }}>
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th style={{ textAlign: 'right' }}>Total Spent</th>
                        <th style={{ textAlign: 'right' }}>Percentage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.categoryDistribution.map((item) => (
                        <tr key={item.category}>
                          <td style={{ fontWeight: 600 }}>{item.category}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{currency}{item.amount.toFixed(2)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                              <div style={{ width: '80px', height: '6px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '5px', overflow: 'hidden' }}>
                                <div style={{ width: `${item.percentage}%`, height: '100%', backgroundColor: 'var(--accent)' }} />
                              </div>
                              <span style={{ fontSize: '0.8rem', width: '36px', textAlign: 'right', fontWeight: 500 }}>
                                {item.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* List of all transactions */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <h3 className="card-title">Statement Ledger ({reportData.transactions.length})</h3>
              
              {reportData.transactions.length === 0 ? (
                <div className="empty-state">
                  <span>No transactions recorded in this period.</span>
                </div>
              ) : (
                <div style={{ maxHeight: '350px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Details</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.transactions.map((tx) => {
                        const isExp = tx.type === 'expense';
                        return (
                          <tr key={tx._id}>
                            <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {new Date(tx.date).toLocaleDateString([], { month: '2-digit', day: '2-digit' })}
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{tx.description || tx.category}</span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{tx.category}</span>
                              </div>
                            </td>
                            <td style={{ 
                              textAlign: 'right', 
                              fontWeight: 700, 
                              fontSize: '0.85rem',
                              color: isExp ? 'var(--error)' : 'var(--success)'
                            }}>
                              {isExp ? '-' : '+'}{currency}{tx.amount.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
