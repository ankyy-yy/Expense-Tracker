import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import finflowLogo from '../assets/finflow-logo.png';

const Login = ({ setCurrentPage }) => {
  const { login, error, setError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    const success = await login(email, password);
    setLoading(false);

    if (success) {
      setCurrentPage('dashboard');
    }
  };

  return (
    <div className="auth-wrapper animate-fade-in">
      <div className="auth-theme-fab">
        <ThemeToggle showLabel />
      </div>
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-logo">
            <img className="auth-logo-img" src={finflowLogo} alt="FinFlow" />
            <span>FinFlow</span>
          </div>
          <h1>Take control of your money</h1>
          <p>
            Track expenses, set budgets, automate recurring bills, and visualize your financial health all in one beautiful dashboard.
          </p>
          <div className="auth-brand-features">
            <div className="auth-feature"><span className="auth-feature-dot" /> Real-time expense tracking</div>
            <div className="auth-feature"><span className="auth-feature-dot" /> Smart budget alerts</div>
            <div className="auth-feature"><span className="auth-feature-dot" /> Recurring transaction automation</div>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="auth-header">
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">Sign in to continue to your dashboard</p>
          </div>

          {error && (
            <div className="error-banner">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-icon-wrap">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.75rem' }}>
              <label className="form-label">Password</label>
              <div className="input-icon-wrap">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="auth-footer">
            Don&apos;t have an account?{' '}
            <a
              href="#"
              className="auth-link"
              onClick={(e) => {
                e.preventDefault();
                setError(null);
                setCurrentPage('register');
              }}
            >
              Create one
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
