import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Info, AlertTriangle, CheckCircle } from 'lucide-react';
import { cn } from '../lib/utils';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

interface ToastProps {
  message: string;
  type?: ToastType;
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
  toastId?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ 
  message, 
  type = 'info', 
  isVisible, 
  onClose, 
  duration = 3000,
  toastId = 0,
  actionLabel,
  onAction,
}) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose, duration, toastId]);

  const icons = {
    info: <Info size={20} className="text-[#C87533] shrink-0" />,
    success: <CheckCircle size={20} className="text-[#C87533] shrink-0" />,
    warning: <AlertTriangle size={20} className="text-[#C87533] shrink-0" />,
    error: <AlertTriangle size={20} className="text-[#C87533] shrink-0" />,
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8, transition: { duration: 0.16 } }}
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px + var(--rest-bar-offset, 0px))' }}
          className="fixed left-4 right-4 z-[430] flex justify-center pointer-events-none"
        >
          <div
            className={cn(
              'min-h-[48px] bg-[#17181A]/95 backdrop-blur-md border border-[#26282C] px-4 py-2 rounded-[12px] flex items-center justify-between gap-3 max-w-md w-full sm:w-auto pointer-events-auto'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              {icons[type]}
              <p className="text-[0.9375rem] font-medium text-[#F2F2F0] leading-snug break-words min-w-0">{message}</p>
            </div>
            {actionLabel && onAction && (
              <button
                type="button"
                onClick={() => {
                  onAction();
                  onClose();
                }}
                className="min-h-[44px] min-w-[44px] px-3 rounded-[12px] bg-[#C87533] text-[#0E0F10] text-[0.9375rem] font-semibold shrink-0 inline-flex items-center justify-center active:opacity-90"
              >
                {actionLabel}
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
