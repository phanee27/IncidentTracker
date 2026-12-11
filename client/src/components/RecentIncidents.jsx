import { Link } from 'react-router-dom';
import { ArrowRight, Inbox } from 'lucide-react';
import { PriorityBadge, StatusBadge } from './Badges';
import EmptyState from './EmptyState';
import { shortId, timeAgo } from '../utils/formatters';

// Compact list of incidents for the dashboards.
export default function RecentIncidents({ title, incidents = [], useUpdatedAt = false, emptyAction }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <Link
          to="/incidents"
          className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
        >
          View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {incidents.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No incidents yet"
          description="Incidents will appear here as soon as they are reported."
          action={emptyAction}
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {incidents.map((incident) => (
            <li key={incident._id}>
              <Link
                to={`/incidents/${incident._id}`}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{incident.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    <span className="font-mono">{shortId(incident._id)}</span>
                    {' · '}
                    {incident.createdBy?.name ?? 'Deleted user'}
                    {' · '}
                    {useUpdatedAt ? `updated ${timeAgo(incident.updatedAt)}` : timeAgo(incident.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <PriorityBadge priority={incident.priority} />
                  <StatusBadge status={incident.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
