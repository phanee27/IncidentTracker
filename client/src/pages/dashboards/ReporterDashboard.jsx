import { Link } from 'react-router-dom';
import { CircleCheck, CircleDot, ListChecks, Plus, Timer } from 'lucide-react';
import StatCard from '../../components/StatCard';
import BreakdownBar from '../../components/BreakdownBar';
import RecentIncidents from '../../components/RecentIncidents';
import { STATUS_STYLES } from '../../utils/constants';

export default function ReporterDashboard({ stats }) {
  const { byStatus } = stats;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="My Total Incidents" value={stats.total} icon={ListChecks} to="/incidents" tone="bg-indigo-50 text-indigo-600" />
        <StatCard label="Open" value={byStatus.Open} icon={CircleDot} to="/incidents?status=Open" tone="bg-blue-50 text-blue-600" />
        <StatCard label="In Progress" value={byStatus['In Progress']} icon={Timer} to="/incidents?status=In+Progress" tone="bg-amber-50 text-amber-600" />
        <StatCard label="Resolved" value={byStatus.Resolved} icon={CircleCheck} to="/incidents?status=Resolved" tone="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentIncidents
            title="Recently Reported Incidents"
            incidents={stats.recent}
            emptyAction={
              <Link to="/incidents/new" className="btn btn-primary">
                <Plus className="h-4 w-4" /> Report your first incident
              </Link>
            }
          />
        </div>
        <BreakdownBar title="My incidents by status" counts={byStatus} styles={STATUS_STYLES} />
      </div>
    </div>
  );
}
