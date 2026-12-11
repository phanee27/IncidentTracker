import { Link } from 'react-router-dom';

// One number on a dashboard. If `to` is given the card links to a filtered list.
export default function StatCard({ label, value, icon: Icon, tone = 'bg-slate-100 text-slate-600', to }) {
  const content = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        {Icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{value ?? 0}</p>
    </>
  );

  const classes = 'card block p-5';
  return to ? (
    <Link to={to} className={`${classes} transition-shadow hover:border-slate-300 hover:shadow-md`}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  );
}
