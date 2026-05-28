import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, AlertCircle, Loader2 } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import finflowLogo from '../assets/finflow-logo.png';

const Register = ({ setCurrentPage }) => {
  const { register, error, setError } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    const success = await register(name, email, password);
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
          <h1>Start your financial journey</h1>
          <p>
            Join thousands who manage their personal finances smarter with budgets, insights, and automated recurring schedules.
          </p>
          <div className="auth-brand-features">
            <div className="auth-feature"><span className="auth-feature-dot" /> Free to get started</div>
            <div className="auth-feature"><span className="auth-feature-dot" /> Dark & light themes</div>
            <div className="auth-feature"><span className="auth-feature-dot" /> Detailed reports & charts</div>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="auth-header">
            <h1 className="auth-title">Create account</h1>
            <p className="auth-subtitle">Set up your FinFlow profile in seconds</p>
          </div>

          {error && (
            <div className="error-banner">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="input-icon-wrap">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  className="form-input"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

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
                  placeholder="Min. 6 characters"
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
                  Creating Account...
                </>
              ) : (
                'Sign Up'
              )}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <a
              href="#"
              className="auth-link"
              onClick={(e) => {
                e.preventDefault();
                setError(null);
                setCurrentPage('login');
              }}
            >
              Sign In
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
