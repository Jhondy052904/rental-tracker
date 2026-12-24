import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MODAL_TRANSITION } from '@/lib/motion';

interface AdaptiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  disabled?: boolean;
  labelledBy?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function AdaptiveModal({
  isOpen,
  onClose,
  disabled = false,
  labelledBy,
  maxWidthClass = 'sm:max-w-lg',
  children,
}: AdaptiveModalProps) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disabled) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, disabled, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/20 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => !disabled && onClose()}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
        >
          <motion.div
            key="modal-panel"
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96 }}
            transition={MODAL_TRANSITION}
            className={`max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/80 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_20px_50px_rgba(59,130,246,0.18)] sm:rounded-3xl sm:pb-0 ${maxWidthClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
