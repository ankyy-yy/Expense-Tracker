import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const ExpenseContext = createContext();

export const ExpenseProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  // Auto-fetch basic data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboard();
      fetchNotifications();
    }
  }, [isAuthenticated]);

  // Dashboard Report
  const fetchDashboard = async () => {
    try {
      const res = await api.get('/reports/dashboard');
      setDashboardData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard summary:', err);
      setDashboardData({
        summary: {
          totalIncome: 0,
          totalExpenses: 0,
          monthlyBalance: 0,
          overallBalance: 0
        },
        pieChartData: [],
        historyData: [],
        recentTransactions: []
      });
    }
  };

  // Notifications
  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await api.put(`/notifications/${id}`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const clearNotifications = async () => {
    try {
      await api.delete('/notifications');
      setNotifications([]);
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };

  // Expenses CRUD
  const fetchExpenses = async (filters = {}) => {
    setLoading(true);
    try {
      const res = await api.get('/expenses', { params: filters });
      setExpenses(res.data);
    } catch (err) {
      console.error('Error fetching expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  const addExpense = async (expenseData) => {
    try {
      const res = await api.post('/expenses', expenseData);
      setExpenses(prev => [res.data, ...prev]);
      await fetchDashboard();
      await fetchNotifications(); // In case budget alert was triggered
      return true;
    } catch (err) {
      console.error('Error adding expense:', err);
      return false;
    }
  };

  const updateExpense = async (id, expenseData) => {
    try {
      const res = await api.put(`/expenses/${id}`, expenseData);
      setExpenses(prev => prev.map(exp => (exp._id === id ? res.data : exp)));
      await fetchDashboard();
      await fetchNotifications();
      return true;
    } catch (err) {
      console.error('Error updating expense:', err);
      return false;
    }
  };

  const deleteExpense = async (id) => {
    try {
      await api.delete(`/expenses/${id}`);
      setExpenses(prev => prev.filter(exp => exp._id !== id));
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error deleting expense:', err);
      return false;
    }
  };

  // Income CRUD
  const fetchIncomes = async (filters = {}) => {
    setLoading(true);
    try {
      const res = await api.get('/income', { params: filters });
      setIncomes(res.data);
    } catch (err) {
      console.error('Error fetching incomes:', err);
    } finally {
      setLoading(false);
    }
  };

  const addIncome = async (incomeData) => {
    try {
      const res = await api.post('/income', incomeData);
      setIncomes(prev => [res.data, ...prev]);
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error adding income:', err);
      return false;
    }
  };

  const updateIncome = async (id, incomeData) => {
    try {
      const res = await api.put(`/income/${id}`, incomeData);
      setIncomes(prev => prev.map(inc => (inc._id === id ? res.data : inc)));
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error updating income:', err);
      return false;
    }
  };

  const deleteIncome = async (id) => {
    try {
      await api.delete(`/income/${id}`);
      setIncomes(prev => prev.filter(inc => inc._id !== id));
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error deleting income:', err);
      return false;
    }
  };

  // Budgets
  const fetchBudgets = async (month) => {
    try {
      const res = await api.get('/budgets', { params: { month } });
      setBudgets(res.data);
    } catch (err) {
      console.error('Error fetching budgets:', err);
    }
  };

  const createBudget = async (category, amount, month) => {
    try {
      await api.post('/budgets', { category, amount, month });
      await fetchBudgets(month);
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error creating budget:', err);
      const message = err.response?.data?.message || 'Failed to create budget';
      return { ok: false, message, status: err.response?.status };
    }
  };

  const setBudget = async (category, amount, month) => {
    try {
      await api.put('/budgets', { category, amount, month });
      await fetchBudgets(month);
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error setting budget:', err);
      return false;
    }
  };

  const deleteBudget = async (id, month) => {
    try {
      await api.delete(`/budgets/${id}`);
      await fetchBudgets(month);
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error deleting budget:', err);
      return false;
    }
  };

  // Recurring Templates
  const fetchRecurring = async () => {
    try {
      const res = await api.get('/recurring');
      setRecurring(res.data);
    } catch (err) {
      console.error('Error fetching recurring transactions:', err);
    }
  };

  const addRecurring = async (recurringData) => {
    try {
      const res = await api.post('/recurring', recurringData);
      setRecurring(prev => [res.data, ...prev]);
      await fetchDashboard();
      return true;
    } catch (err) {
      console.error('Error adding recurring template:', err);
      return false;
    }
  };

  const toggleRecurringActive = async (id) => {
    try {
      const res = await api.put(`/recurring/${id}/toggle`);
      setRecurring(prev => prev.map(rec => (rec._id === id ? res.data : rec)));
      return true;
    } catch (err) {
      console.error('Error toggling recurring transaction active state:', err);
      return false;
    }
  };

  const deleteRecurring = async (id) => {
    try {
      await api.delete(`/recurring/${id}`);
      setRecurring(prev => prev.filter(rec => rec._id !== id));
      return true;
    } catch (err) {
      console.error('Error deleting recurring transaction:', err);
      return false;
    }
  };

  return (
    <ExpenseContext.Provider
      value={{
        dashboardData,
        expenses,
        incomes,
        budgets,
        recurring,
        notifications,
        loading,
        fetchDashboard,
        fetchNotifications,
        markNotificationRead,
        clearNotifications,
        fetchExpenses,
        addExpense,
        updateExpense,
        deleteExpense,
        fetchIncomes,
        addIncome,
        updateIncome,
        deleteIncome,
        fetchBudgets,
        createBudget,
        setBudget,
        deleteBudget,
        fetchRecurring,
        addRecurring,
        toggleRecurringActive,
        deleteRecurring
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = () => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
};
