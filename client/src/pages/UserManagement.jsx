import { useEffect, useMemo, useState } from 'react';
import { Search, SearchX } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { PageLoader, Spinner } from '../components/Loader';
import { RoleBadge } from '../components/Badges';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { getUsers, updateUserRole } from '../services/userService';
import { ROLE_LABELS } from '../utils/constants';
import { formatDate, getErrorMessage, initials } from '../utils/formatters';

const ROLE_TABS = ['all', 'admin', 'agent', 'reporter'];

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [toast]);

  const counts = useMemo(() => {
    const result = { all: users.length, admin: 0, agent: 0, reporter: 0 };
    users.forEach((u) => {
      result[u.role] += 1;
    });
    return result;
  }, [users]);

  // Filtering happens in the browser: the user list is small.
  const visibleUsers = users.filter((u) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || u.name.toLowerCase().includes(term) || u.email.includes(term);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleRoleChange = async (target, role) => {
    setSavingId(target._id);
    try {
      const updated = await updateUserRole(target._id, role);
      setUsers((current) => current.map((u) => (u._id === updated._id ? updated : u)));
      toast.success(`${updated.name} is now a ${ROLE_LABELS[role]}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="User Management"
        description="View registered users and switch them between Reporter and Support Agent."
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {ROLE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRoleFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  roleFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'all' ? 'All' : `${ROLE_LABELS[tab]}s`}
                <span className="ml-1.5 text-xs text-slate-400 tabular-nums">{counts[tab]}</span>
              </button>
            ))}
          </div>
          <div className="relative md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-9"
              placeholder="Search by name or email…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search users"
            />
          </div>
        </div>

        {loading ? (
          <PageLoader label="Loading users…" />
        ) : visibleUsers.length === 0 ? (
          <EmptyState icon={SearchX} title="No users found" description="Try another search or role filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['User', 'Role', 'Joined', 'Change role'].map((column) => (
                    <th key={column} scope="col" className="px-5 py-3 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((u) => {
                  const isSelf = u._id === currentUser._id;
                  const locked = u.role === 'admin';
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                            {initials(u.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900">
                              {u.name}
                              {isSelf && <span className="ml-2 text-xs font-normal text-slate-400">(you)</span>}
                            </p>
                            <p className="truncate text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-slate-600">{formatDate(u.createdAt)}</td>
                      <td className="px-5 py-3">
                        {locked ? (
                          <span className="text-xs text-slate-400">Admin roles cannot be changed</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              className="input w-44"
                              value={u.role}
                              disabled={savingId === u._id}
                              onChange={(event) => handleRoleChange(u, event.target.value)}
                              aria-label={`Change role for ${u.name}`}
                            >
                              <option value="reporter">Reporter</option>
                              <option value="agent">Support Agent</option>
                            </select>
                            {savingId === u._id && <Spinner className="h-4 w-4 text-slate-400" />}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
