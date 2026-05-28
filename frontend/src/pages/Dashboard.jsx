import React, { useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../utils/currency';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  ArrowUpRight, 
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart,
  Bar,
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';

const COLORS = [
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#10b981',
  '#06b6d4',
  '#f59e0b',
  '#ef4444',
  '#ec4899'
];

const Dashboard = () => {
  const { user } = useAuth();
  const { dashboardData, fetchDashboard } = useExpenses();
  const currency = useCurrency();

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (!dashboardData) {
    return (
      <div className="empty-state animate-fade-in" style={{ minHeight: '50vh' }}>
        <Loader2 size={36} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <h2>Loading your financial dashboard...</h2>
      </div>
    );
  }

  const { summary, pieChartData, historyData, recentTransactions } = dashboardData;

  const monthlyNet = (summary.totalIncome || 0) - (summary.totalExpenses || 0);
  const savingsRate = summary.totalIncome
    ? Math.max(0, Math.min(100, (monthlyNet / summary.totalIncome) * 100))
    : 0;
  const expenseShare = summary.totalIncome
    ? Math.max(0, Math.min(100, (summary.totalExpenses / summary.totalIncome) * 100))
    : 0;

  const savingsHistory = historyData.map((d) => ({
    name: d.name,
    net: (d.income || 0) - (d.expense || 0),
  }));

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name}! Here is your current financial summary.</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="card metric-card income">
          <div className="metric-icon-wrapper">
            <TrendingUp size={24} />
          </div>
          <div>
            <div className="metric-label">Monthly Income</div>
            <div className="metric-value">{currency}{summary.totalIncome.toLocaleString()}</div>
          </div>
        </div>

        <div className="card metric-card expense">
          <div className="metric-icon-wrapper">
            <TrendingDown size={24} />
          </div>
          <div>
            <div className="metric-label">Monthly Expenses</div>
            <div className="metric-value">{currency}{summary.totalExpenses.toLocaleString()}</div>
          </div>
        </div>

        <div className="card metric-card balance">
          <div className="metric-icon-wrapper">
            <Wallet size={24} />
          </div>
          <div>
            <div className="metric-label">All-Time Balance</div>
            <div className="metric-value" style={{ color: summary.overallBalance >= 0 ? 'var(--text-primary)' : 'var(--error)' }}>
              {summary.overallBalance < 0 ? '-' : ''}{currency}{Math.abs(summary.overallBalance).toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="dashboard-grid">
        {/* Cash Flow Over Time */}
        <div className="card">
          <h3 className="card-title">Cash Flow & Savings</h3>
          <div className="chart-container-wrapper">
            {historyData.length === 0 || (historyData.length === 1 && historyData[0].income === 0 && historyData[0].expense === 0) ? (
              <div className="empty-state" style={{ height: '100%' }}>
                <span>No historic data available yet. Add transactions to see charts.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={historyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--success)" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="var(--success)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--error)" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="var(--error)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} tickLine={false} />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="chart-tooltip">
                            <p className="chart-tooltip-label">{label}</p>
                            {payload.map((p, i) => (
                              <p key={i} className="chart-tooltip-value" style={{ color: p.color }}>
                                {p.name}: {currency}{p.value.toLocaleString()}
                              </p>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area type="monotone" name="Income" dataKey="income" stroke="var(--success)" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={2} />
                  <Area type="monotone" name="Expense" dataKey="expense" stroke="var(--error)" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Expenses by Category */}
        <div className="card">
          <h3 className="card-title">Expense Distribution</h3>
          <div className="chart-container-wrapper" style={{ height: '300px' }}>
            {pieChartData.length === 0 ? (
              <div className="empty-state" style={{ height: '100%' }}>
                <span>No expense data for this month.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${currency}${value.toLocaleString()}`, 'Spent']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-primary)'
                    }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                    labelStyle={{ color: 'var(--text-secondary)' }}
                  />
                  <Legend 
                    layout="horizontal" 
                    verticalAlign="bottom" 
                    align="center" 
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Additional Insights */}
      <div className="dashboard-grid" style={{ marginTop: '1.5rem' }}>
        {/* Net Savings Trend */}
        <div className="card">
          <h3 className="card-title">Net Savings Trend</h3>
          <div className="chart-container-wrapper">
            {savingsHistory.length === 0 ? (
              <div className="empty-state" style={{ height: '100%' }}>
                <span>No historic data available yet.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={savingsHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-secondary)" fontSize={11} tickLine={false} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const p = payload[0];
                        return (
                          <div className="chart-tooltip">
                            <p className="chart-tooltip-label">{label}</p>
                            <p className="chart-tooltip-value" style={{ color: p.value >= 0 ? 'var(--success)' : 'var(--error)' }}>
                              Net: {p.value < 0 ? '-' : ''}{currency}{Math.abs(p.value).toLocaleString()}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="net"
                    name="Net Savings"
                    radius={[6, 6, 0, 0]}
                    fill="var(--accent)"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Summary Ratios */}
        <div className="card">
          <h3 className="card-title">Summary Ratios</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span className="form-label" style={{ marginBottom: 0 }}>Savings Rate</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{savingsRate.toFixed(1)}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${savingsRate}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--success-light), var(--success))',
                  }}
                />
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                Portion of your income you are currently keeping as savings.
              </p>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span className="form-label" style={{ marginBottom: 0 }}>Expense Share of Income</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{expenseShare.toFixed(1)}%</span>
              </div>
              <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${expenseShare}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--error-light), var(--error))',
                  }}
                />
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                How much of your income is currently being spent.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row - Recent Transactions */}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Recent Transactions</h3>
        
        {recentTransactions.length === 0 ? (
          <div className="empty-state">
            <span>You haven't recorded any transactions yet! Go to the Expenses or Income tab.</span>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => {
                  const isExp = tx.type === 'expense';
                  const amount = Number.isFinite(Number(tx.amount)) ? Number(tx.amount) : 0;
                  return (
                    <tr key={tx._id}>
                      <td style={{ fontWeight: 500 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {isExp ? (
                            <ArrowDownRight size={16} style={{ color: 'var(--error)' }} />
                          ) : (
                            <ArrowUpRight size={16} style={{ color: 'var(--success)' }} />
                          )}
                          <span>{tx.description || (isExp ? 'Expense' : 'Income')}</span>
                          {tx.isRecurring && (
                            <span 
                              style={{ 
                                fontSize: '0.65rem', 
                                backgroundColor: 'var(--accent-light)', 
                                color: 'var(--accent)', 
                                padding: '0.1rem 0.35rem', 
                                borderRadius: '4px',
                                fontWeight: 600
                              }}
                            >
                              Recurring
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${tx.type}`}>
                          {tx.category}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(tx.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td style={{ 
                        textAlign: 'right', 
                        fontWeight: 700, 
                        color: isExp ? 'var(--error)' : 'var(--success)'
                      }}>
                        {isExp ? '-' : '+'}{currency}{amount.toFixed(2)}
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
  );
};

export default Dashboard;
