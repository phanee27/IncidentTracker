import { Archive, CircleCheck, CircleDot, ListChecks, Timer, Users } from 'lucide-react';
import StatCard from '../../components/StatCard';
import BreakdownBar from '../../components/BreakdownBar';
import RecentIncidents from '../../components/RecentIncidents';
import { PRIORITY_STYLES, STATUS_STYLES } from '../../utils/constants';

export default function AdminDashboard({ stats }) {
  const { byStatus } = stats;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Incidents" value={stats.total} icon={ListChecks} to="/incidents" tone="bg-indigo-50 text-indigo-600" />
        <StatCard label="Open" value={byStatus.Open} icon={CircleDot} to="/incidents?status=Open" tone="bg-blue-50 text-blue-600" />
        <StatCard label="In Progress" value={byStatus['In Progress']} icon={Timer} to="/incidents?status=In+Progress" tone="bg-amber-50 text-amber-600" />
        <StatCard label="Resolved" value={byStatus.Resolved} icon={CircleCheck} to="/incidents?status=Resolved" tone="bg-emerald-50 text-emerald-600" />
        <StatCard label="Closed" value={byStatus.Closed} icon={Archive} to="/incidents?status=Closed" tone="bg-slate-100 text-slate-600" />
        <StatCard label="Total Users" value={stats.totalUsers} icon={Users} to="/users" tone="bg-violet-50 text-violet-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentIncidents title="Recent Incidents" incidents={stats.recent} />
        </div>
        <div className="space-y-6">
          <BreakdownBar title="Incidents by status" counts={byStatus} styles={STATUS_STYLES} />
          <BreakdownBar title="Incidents by priority" counts={stats.byPriority} styles={PRIORITY_STYLES} />
        </div>
      </div>
    </div>
  );
}
