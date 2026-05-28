import React from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { ExpenseProvider } from './context/ExpenseContext'
import './index.css'
import App from './App.jsx'

// This app uses internal state (not URL routing). If the user lands on a deep link
// like /login, normalize back to / so refresh doesn't show a blank screen.
if (window.location.pathname !== '/' && !window.location.pathname.startsWith('/@')) {
  window.history.replaceState({}, '', '/');
}

const rootEl = document.getElementById('root');

createRoot(rootEl).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <ExpenseProvider>
          <App />
        </ExpenseProvider>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
)
