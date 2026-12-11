import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { PageLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import AdminDashboard from './dashboards/AdminDashboard';
import AgentDashboard from './dashboards/AgentDashboard';
import ReporterDashboard from './dashboards/ReporterDashboard';
import useAuth from '../hooks/useAuth';
import { getStats } from '../services/incidentService';
import { getErrorMessage } from '../utils/formatters';

const DASHBOARDS = {
  admin: AdminDashboard,
  agent: AgentDashboard,
  reporter: ReporterDashboard,
};

const SUBTITLES = {
  admin: 'Overview of all incidents and users.',
  agent: 'Incidents waiting for support and your assigned work.',
  reporter: 'Track the IT issues you have reported.',
};

// Loads the role-specific statistics and shows the matching dashboard.
export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    getStats()
      .then((data) => !ignore && setStats(data))
      .catch((err) => !ignore && setError(getErrorMessage(err)));
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const RoleDashboard = DASHBOARDS[user.role];

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        description={SUBTITLES[user.role]}
        actions={
          <Link to="/incidents/new" className="btn btn-primary">
            <Plus className="h-4 w-4" /> Report Incident
          </Link>
        }
      />

      {error ? (
        <div className="card">
          <EmptyState
            title="Could not load dashboard"
            description={error}
            action={
              <button type="button" className="btn btn-secondary" onClick={() => {
                  setError('');
                  setReloadKey((key) => key + 1);
                }}>
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            }
          />
        </div>
      ) : stats ? (
        <RoleDashboard stats={stats} />
      ) : (
        <PageLoader label="Loading dashboard…" />
      )}
    </>
  );
}
