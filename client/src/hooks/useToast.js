import { useContext } from 'react';
import { ToastContext } from '../context/ToastContext';

// Returns { success, error, info } functions that show a toast message.
export default function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
