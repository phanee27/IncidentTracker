// A simple stacked bar with a legend, built with plain divs (no chart library).
// counts: { Open: 3, Resolved: 1, ... }  styles: STATUS_STYLES or PRIORITY_STYLES (uses .bar)
export default function BreakdownBar({ title, counts = {}, styles }) {
  const entries = Object.entries(counts);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <div className="card p-5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>

      <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        {total > 0 &&
          entries.map(([key, count]) =>
            count > 0 ? (
              <div
                key={key}
                className={styles[key]?.bar}
                style={{ width: `${(count / total) * 100}%` }}
                title={`${key}: ${count}`}
              />
            ) : null
          )}
      </div>

      <ul className="mt-4 space-y-2.5">
        {entries.map(([key, count]) => (
          <li key={key} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <span className={`h-2.5 w-2.5 rounded-sm ${styles[key]?.bar}`} aria-hidden="true" />
              {key}
            </span>
            <span className="font-medium text-slate-900 tabular-nums">
              {count}
              <span className="ml-2 text-xs font-normal text-slate-400">
                {total ? Math.round((count / total) * 100) : 0}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
