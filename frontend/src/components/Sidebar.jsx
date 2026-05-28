import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  DollarSign,
  Wallet,
  BarChart3,
  Settings,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import finflowLogo from '../assets/finflow-logo.png';

const Sidebar = ({ currentPage, setCurrentPage, isOpen, toggleSidebar }) => {
  const { user, logout } = useAuth();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'income', label: 'Income', icon: DollarSign },
    { id: 'budgets', label: 'Budgets', icon: Wallet },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleLinkClick = (id) => {
    setCurrentPage(id);
    if (isOpen) toggleSidebar();
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'show' : ''}`}
        onClick={toggleSidebar}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'show' : ''}`}>
        <div className="sidebar-logo">
          <img className="sidebar-logo-icon" src={finflowLogo} alt="FinFlow" />
          <span className="sidebar-logo-text">FinFlow</span>
        </div>

        <nav style={{ flex: 1 }}>
          <ul className="sidebar-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <li key={item.id}>
                  <a
                    className={`sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={() => handleLinkClick(item.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && handleLinkClick(item.id)}
                  >
                    <Icon size={18} strokeWidth={isActive ? 2.25 : 2} />
                    <span>{item.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-actions">
            <ThemeToggle />
            <button
              className="theme-toggle-btn"
              onClick={logout}
              title="Log Out"
              type="button"
            >
              <LogOut size={18} />
            </button>
          </div>

          {user && (
            <div className="user-profile-badge">
              <div className="user-avatar">{getInitials(user.name)}</div>
              <div className="user-info">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
