import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { PriorityBadge, StatusBadge } from './Badges';
import useAuth from '../hooks/useAuth';
import { canDeleteIncident, canEditIncident } from '../utils/permissions';
import { formatDate, shortId } from '../utils/formatters';

const COLUMNS = ['ID', 'Title', 'Category', 'Priority', 'Status', 'Reported By', 'Assigned Agent', 'Created', ''];

export default function IncidentTable({ incidents, onDelete }) {
  const { user } = useAuth();

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            {COLUMNS.map((column) => (
              <th
                key={column || 'actions'}
                scope="col"
                className="px-3 py-3 text-left align-bottom text-xs font-medium tracking-wide text-slate-500 uppercase first:pl-5 last:pr-5"
              >
                {column || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {incidents.map((incident) => (
            <tr key={incident._id} className="transition-colors hover:bg-slate-50/70">
              <td className="py-3 pr-3 pl-5 font-mono text-xs whitespace-nowrap text-slate-500">
                {shortId(incident._id)}
              </td>
              <td className="max-w-[13rem] px-3 py-3">
                <Link
                  to={`/incidents/${incident._id}`}
                  className="block truncate font-medium text-slate-900 hover:text-indigo-600"
                  title={incident.title}
                >
                  {incident.title}
                </Link>
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-slate-600">{incident.category}</td>
              <td className="px-3 py-3">
                <PriorityBadge priority={incident.priority} />
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={incident.status} />
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                {incident.createdBy?.name ?? 'Deleted user'}
              </td>
              <td className="px-3 py-3 whitespace-nowrap">
                {incident.assignedTo ? (
                  <span className="text-slate-600">{incident.assignedTo.name}</span>
                ) : (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-slate-600">{formatDate(incident.createdAt)}</td>
              <td className="py-3 pr-5 pl-3">
                <div className="flex items-center justify-end gap-0.5">
                  <Link
                    to={`/incidents/${incident._id}`}
                    className="btn-icon"
                    title="View details"
                    aria-label={`View ${incident.title}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Link>
                  {canEditIncident(user, incident) && (
                    <Link
                      to={`/incidents/${incident._id}/edit`}
                      className="btn-icon"
                      title={user.role === 'agent' ? 'Update incident' : 'Edit incident'}
                      aria-label={`Edit ${incident.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                  )}
                  {canDeleteIncident(user, incident) && (
                    <button
                      type="button"
                      className="btn-icon hover:bg-red-50 hover:text-red-600"
                      onClick={() => onDelete(incident)}
                      title="Delete incident"
                      aria-label={`Delete ${incident.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
