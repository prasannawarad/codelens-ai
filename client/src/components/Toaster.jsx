import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((message, kind = 'ok') => {
    const id = ++idRef.current;
    setToasts((list) => [...list, { id, message, kind }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4200);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      {/* Below md, clear the 56px bottom tab bar as well as the safe-area insets. */}
      <div className="pointer-events-none fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] right-[max(0.75rem,env(safe-area-inset-right))] z-[60] flex flex-col gap-2 md:bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:left-auto md:right-[max(1.25rem,env(safe-area-inset-right))] md:w-80">
        {toasts.map((t) => (
          // The alert tints are translucent, so an opaque layer sits behind them.
          <div key={t.id} className="rise pointer-events-auto rounded-lg bg-ink-900 shadow-2xl">
            <div className={`break-words ${t.kind === 'error' ? 'alert-error' : 'alert-ok'}`}>
              {t.message}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
