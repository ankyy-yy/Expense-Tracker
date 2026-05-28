import React from 'react';

const BudgetProgress = ({ spent, limit, category, currency = '$' }) => {
  const safeLimit = parseFloat(limit) || 0;
  const safeSpent = parseFloat(spent) || 0;
  
  if (safeLimit === 0) {
    return (
      <div className="budget-progress-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
          <span style={{ fontWeight: 500 }}>{category}</span>
          <span style={{ color: 'var(--text-muted)' }}>No budget set</span>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
          Spent: {currency}{safeSpent.toFixed(2)}
        </div>
      </div>
    );
  }

  const percentage = Math.min((safeSpent / safeLimit) * 100, 100);
  const remaining = safeLimit - safeSpent;

  // Determine indicator color
  let barColor = 'var(--success)';
  if (safeSpent > safeLimit) {
    barColor = 'var(--error)';
  } else if (percentage >= 80) {
    barColor = 'var(--warning)';
  }

  return (
    <div className="budget-progress-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
        <span style={{ fontWeight: 600 }}>{category}</span>
        <span style={{ fontWeight: 600, color: safeSpent > safeLimit ? 'var(--error)' : 'var(--text-primary)' }}>
          {percentage.toFixed(0)}%
        </span>
      </div>
      
      <div className="budget-progress-bar-bg">
        <div 
          className="budget-progress-bar-fill" 
          style={{ 
            width: `${percentage}%`, 
            backgroundColor: barColor 
          }}
        />
      </div>

      <div className="budget-stats">
        <span>Spent: {currency}{safeSpent.toFixed(2)}</span>
        <span>Limit: {currency}{safeLimit.toFixed(2)}</span>
      </div>
      
      <div style={{ 
        textAlign: 'right', 
        fontSize: '0.75rem', 
        fontWeight: 500, 
        marginTop: '0.15rem',
        color: remaining < 0 ? 'var(--error)' : 'var(--text-muted)'
      }}>
        {remaining < 0 ? `Over budget by ${currency}${Math.abs(remaining).toFixed(2)}` : `Remaining: ${currency}${remaining.toFixed(2)}`}
      </div>
    </div>
  );
};

export default BudgetProgress;
