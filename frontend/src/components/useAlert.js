import { createContext, useContext } from 'react';

export const AlertContext = createContext(null);

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    throw new Error('useAlert must be used inside AlertProvider');
  }
  return ctx;
}
