import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  swatchColor?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-2.5 bg-[#141416] border border-[#262629] px-4 py-2.5 text-xs tracking-wide text-[#F4F4F0] rounded-none whitespace-nowrap"
          >
            {toast.swatchColor ? (
              <span
                className="w-3.5 h-3.5 rounded-full border border-[#F4F4F0]/25 shrink-0"
                style={{ backgroundColor: toast.swatchColor }}
                aria-hidden="true"
              />
            ) : (
              <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0" strokeWidth={1.75} />
            )}
            <span className="tabular-nums">{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
