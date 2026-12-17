/** Accessible segmented tabs. `tabs` is [{ key, label, count }]. */
export default function Tabs({ tabs, active, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200/70">
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.key)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${selected ? 'bg-forest text-white shadow-sm' : 'text-ink/70 hover:bg-mint/60 hover:text-forest'}`}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className={`rounded-full px-2 text-xs ${selected ? 'bg-white/20' : 'bg-slate-100 text-slate-600'}`}>{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
