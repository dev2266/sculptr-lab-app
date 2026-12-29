import React, { createContext, useContext, useState, useCallback } from 'react';
import { Toast, ToastType } from '../components/Toast';

export interface ToastAction {
  label: string;
  onAction: () => void | Promise<void>;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number, action?: ToastAction) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    type: ToastType;
    isVisible: boolean;
    duration?: number;
    action?: ToastAction;
  }>({
    id: 0,
    message: '',
    type: 'info',
    isVisible: false,
  });

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', duration: number = 3000, action?: ToastAction) => {
      setToast((prev) => ({
        id: prev.id + 1,
        message,
        type,
        isVisible: true,
        duration,
        action,
      }));
    },
    []
  );

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, isVisible: false, action: undefined }));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toast
        toastId={toast.id}
        message={toast.message}
        type={toast.type}
        isVisible={toast.isVisible}
        onClose={hideToast}
        duration={toast.duration}
        actionLabel={toast.action?.label}
        onAction={toast.action?.onAction}
      />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
