import { useAuth } from '../context/AuthContext';

export const normalizeCurrency = (value) => {
  const raw = String(value ?? '').trim();
  const symbol = raw.match(/[₹$€£¥]/)?.[0];
  return symbol || '$';
};

export const useCurrency = () => {
  const { user } = useAuth();
  return normalizeCurrency(user?.currency);
};

export const formatMoney = (amount, currency = '$') => {
  const value = Number(amount);
  const safeAmount = Number.isFinite(value) ? value : 0;
  return `${normalizeCurrency(currency)}${safeAmount.toFixed(2)}`;
};
