import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import IncidentForm from '../components/IncidentForm';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Loader';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { getIncident, updateIncident } from '../services/incidentService';
import { getUsers } from '../services/userService';
import { EDITABLE_FIELDS } from '../utils/constants';
import { canEditIncident } from '../utils/permissions';
import { getErrorMessage, shortId } from '../utils/formatters';

export default function EditIncident() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user.role === 'admin';

  useEffect(() => {
    let ignore = false;
    // Admins also need the list of agents for the "Assigned agent" dropdown.
    Promise.all([getIncident(id), isAdmin ? getUsers({ role: 'agent' }) : Promise.resolve([])])
      .then(([incidentData, agentList]) => {
        if (ignore) return;
        setIncident(incidentData);
        setAgents(agentList);
      })
      .catch((error) => !ignore && setLoadError(getErrorMessage(error)));
    return () => {
      ignore = true;
    };
  }, [id, isAdmin]);

  const handleSubmit = async (data) => {
    setSubmitting(true);
    try {
      await updateIncident(id, data);
      toast.success('Incident updated');
      navigate(`/incidents/${id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  const backLink = (
    <Link to={`/incidents/${id}`} className="btn btn-secondary">
      <ArrowLeft className="h-4 w-4" /> Back to incident
    </Link>
  );

  if (loadError) {
    return (
      <div className="card">
        <EmptyState title="Incident unavailable" description={loadError} action={backLink} />
      </div>
    );
  }
  if (!incident) return <PageLoader label="Loading incident…" />;

  if (!canEditIncident(user, incident)) {
    return (
      <div className="card">
        <EmptyState
          icon={Lock}
          title="This incident can no longer be edited"
          description="Reporters can only edit their own incidents while the status is Open."
          action={backLink}
        />
      </div>
    );
  }

  const isAgent = user.role === 'agent';

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to={`/incidents/${id}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to incident
      </Link>

      <PageHeader
        title={isAgent ? 'Update Incident' : 'Edit Incident'}
        description={
          isAgent
            ? 'Change the status and priority, and record how the issue was resolved.'
            : `Editing ${shortId(incident._id)}`
        }
      />

      {/* Agents cannot edit the title/description, so show them as context. */}
      {isAgent && (
        <div className="card mb-6 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs text-slate-500">{shortId(incident._id)}</span>
            <StatusBadge status={incident.status} />
            <PriorityBadge priority={incident.priority} />
          </div>
          <h2 className="mt-2 font-semibold text-slate-900">{incident.title}</h2>
          <p className="mt-1 text-sm whitespace-pre-line text-slate-600">{incident.description}</p>
        </div>
      )}

      <IncidentForm
        initialValues={{
          title: incident.title,
          description: incident.description,
          category: incident.category,
          priority: incident.priority,
          status: incident.status,
          assignedTo: incident.assignedTo?._id || '',
          resolutionNotes: incident.resolutionNotes || '',
        }}
        editableFields={EDITABLE_FIELDS[user.role]}
        agents={agents}
        currentStatus={incident.status}
        submitLabel="Save changes"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/incidents/${id}`)}
      />
    </div>
  );
}
