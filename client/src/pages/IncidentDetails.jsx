import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Pencil, Trash2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/Loader';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { deleteIncident, getIncident } from '../services/incidentService';
import { STATUSES } from '../utils/constants';
import { canDeleteIncident, canEditIncident } from '../utils/permissions';
import { formatDateTime, getErrorMessage, shortId } from '../utils/formatters';

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-right text-sm font-medium text-slate-900">{children}</dd>
    </div>
  );
}

function PersonCell({ person, fallback }) {
  if (!person) return <span className="font-normal text-slate-400">{fallback}</span>;
  return (
    <>
      {person.name}
      <span className="block text-xs font-normal text-slate-500">{person.email}</span>
    </>
  );
}

// Visual Open -> In Progress -> Resolved -> Closed progress.
function StatusTimeline({ status }) {
  const currentIndex = STATUSES.indexOf(status);
  return (
    <ol className="space-y-4">
      {STATUSES.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li key={step} className="flex items-center gap-3">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                done
                  ? 'bg-indigo-600 text-white'
                  : current
                    ? 'bg-indigo-50 text-indigo-700 ring-2 ring-indigo-600'
                    : 'bg-slate-100 text-slate-400'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <span className={`text-sm ${current ? 'font-semibold text-slate-900' : done ? 'text-slate-700' : 'text-slate-400'}`}>
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function IncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    getIncident(id)
      .then((data) => !ignore && setIncident(data))
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncident(id);
      toast.success('Incident deleted');
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const backLink = (
    <Link to="/incidents" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" /> Back to incidents
    </Link>
  );

  if (error) {
    return (
      <>
        {backLink}
        <div className="card">
          <EmptyState title="Incident unavailable" description={error} />
        </div>
      </>
    );
  }
  if (!incident) return <PageLoader label="Loading incident…" />;

  const canEdit = canEditIncident(user, incident);
  const canDelete = canDeleteIncident(user, incident);

  return (
    <>
      {backLink}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs text-slate-500">{shortId(incident._id)}</span>
            <StatusBadge status={incident.status} />
            <PriorityBadge priority={incident.priority} />
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight break-words text-slate-900">{incident.title}</h1>
        </div>
        {(canEdit || canDelete) && (
          <div className="flex shrink-0 gap-2">
            {canEdit && (
              <Link to={`/incidents/${incident._id}/edit`} className="btn btn-secondary">
                <Pencil className="h-4 w-4" /> {user.role === 'agent' ? 'Update' : 'Edit'}
              </Link>
            )}
            {canDelete && (
              <button type="button" className="btn btn-secondary text-red-600 hover:bg-red-50" onClick={() => setConfirmOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <h2 className="text-sm font-semibold text-slate-900">Description</h2>
            <p className="mt-3 text-sm leading-6 whitespace-pre-line text-slate-700">{incident.description}</p>
          </section>

          <section className="card p-6">
            <h2 className="text-sm font-semibold text-slate-900">Resolution notes</h2>
            {incident.resolutionNotes ? (
              <p className="mt-3 text-sm leading-6 whitespace-pre-line text-slate-700">{incident.resolutionNotes}</p>
            ) : (
              <p className="mt-3 text-sm text-slate-400">No resolution notes have been added yet.</p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card px-5 py-2">
            <dl className="divide-y divide-slate-100">
              <DetailRow label="Status"><StatusBadge status={incident.status} /></DetailRow>
              <DetailRow label="Priority"><PriorityBadge priority={incident.priority} /></DetailRow>
              <DetailRow label="Category">{incident.category}</DetailRow>
              <DetailRow label="Reported by"><PersonCell person={incident.createdBy} fallback="Deleted user" /></DetailRow>
              <DetailRow label="Assigned agent"><PersonCell person={incident.assignedTo} fallback="Unassigned" /></DetailRow>
              <DetailRow label="Created">{formatDateTime(incident.createdAt)}</DetailRow>
              <DetailRow label="Last updated">{formatDateTime(incident.updatedAt)}</DetailRow>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Progress</h2>
            <StatusTimeline status={incident.status} />
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete incident?"
        message={`"${incident.title}" will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete incident"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
