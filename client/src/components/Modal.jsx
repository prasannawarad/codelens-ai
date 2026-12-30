export default function Modal({ title, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/70 p-0 sm:items-start sm:p-4 sm:pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`rise max-h-[90dvh] w-full overflow-y-auto ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} rounded-t-2xl sm:rounded-xl border border-edge-bright bg-ink-900 shadow-[0_24px_80px_rgb(0_0_0/0.55)]`}
      >
        <div className="flex items-center justify-between border-b border-edge px-5 py-3.5">
          <h2 className="font-display text-[15px] font-semibold text-snow">{title}</h2>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-md text-xl leading-none text-fog transition-colors hover:bg-ink-800 hover:text-snow"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5">{children}</div>
      </div>
    </div>
  );
}
