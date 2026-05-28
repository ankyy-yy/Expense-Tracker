import React, { useState, useRef, useEffect } from 'react';
import { Bell, Trash2, CheckCircle } from 'lucide-react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

const Navbar = ({ pageTitle }) => {
  const { user } = useAuth();
  const { notifications, markNotificationRead, clearNotifications } = useExpenses();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pageDescriptions = {
    Dashboard: 'Your financial overview at a glance',
    Expenses: 'Track and manage spending',
    Income: 'Monitor your income streams',
    Budgets: 'Set limits by category',
    Reports: 'Analytics and insights',
    Settings: 'Profile and preferences',
  };

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        <div>
          <h2 className="topbar-title">{pageTitle}</h2>
          <p className="topbar-subtitle">{pageDescriptions[pageTitle] || 'FinFlow'}</p>
        </div>
      </div>

      <div className="topbar-actions" ref={dropdownRef}>
        <ThemeToggle />
        {user && (
          <span className="topbar-user-hint">{user.name}</span>
        )}
        <button
          className="notifications-icon-wrapper"
          onClick={() => setShowDropdown(!showDropdown)}
          type="button"
          aria-label="Notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="notifications-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>

        {showDropdown && (
          <div className="notifications-dropdown animate-scale-in">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: '0.75rem',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '0.5rem',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
              {notifications.length > 0 && (
                <button
                  onClick={clearNotifications}
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--error)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                  }}
                >
                  <Trash2 size={12} /> Clear all
                </button>
              )}
            </div>

            <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div className="empty-state" style={{ padding: '1.5rem 0' }}>
                  <span style={{ fontSize: '0.85rem' }}>No notifications yet</span>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: '0.82rem', lineHeight: 1.4 }}>{n.message}</p>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {new Date(n.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    {!n.isRead && (
                      <button
                        onClick={() => markNotificationRead(n._id)}
                        type="button"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent)',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                        title="Mark as read"
                      >
                        <CheckCircle size={16} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
