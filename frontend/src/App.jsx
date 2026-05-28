import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import Income from './pages/Income';
import Budgets from './pages/Budgets';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import { Loader2 } from 'lucide-react';
import ThemeToggle from './components/ThemeToggle';
import finflowLogo from './assets/finflow-logo.png';

function App() {
  const { isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-screen-theme">
          <ThemeToggle />
        </div>
        <img className="loading-logo" src={finflowLogo} alt="FinFlow" />
        <Loader2 size={44} className="loading-spinner animate-spin" />
        <h3>Loading FinFlow...</h3>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (currentPage === 'register') {
      return <Register setCurrentPage={setCurrentPage} />;
    }
    return <Login setCurrentPage={setCurrentPage} />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'expenses':
        return <Expenses />;
      case 'income':
        return <Income />;
      case 'budgets':
        return <Budgets />;
      case 'reports':
        return <Reports />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  const getPageTitle = () => {
    const titles = {
      dashboard: 'Dashboard',
      expenses: 'Expenses',
      income: 'Income',
      budgets: 'Budgets',
      reports: 'Reports',
      settings: 'Settings',
    };
    return titles[currentPage] || 'FinFlow';
  };

  return (
    <div className="app-container">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isOpen={isMobileSidebarOpen}
        toggleSidebar={toggleMobileSidebar}
      />

      <div className="app-main">
        <Navbar pageTitle={getPageTitle()} />
        <main className="main-content">{renderPage()}</main>
      </div>
    </div>
  );
}

export default App;
