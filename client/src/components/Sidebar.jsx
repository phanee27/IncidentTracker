import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CirclePlus, LayoutDashboard, ListChecks, LogOut, UserCheck, Users, X } from 'lucide-react';
import Logo from './Logo';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { ROLE_LABELS } from '../utils/constants';
import { initials } from '../utils/formatters';

// Navigation links per role. `roles` lists who can see the link.
const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'agent', 'reporter'] },
  { label: 'All Incidents', to: '/incidents', icon: ListChecks, roles: ['admin', 'agent'] },
  { label: 'My Incidents', to: '/incidents', icon: ListChecks, roles: ['reporter'] },
  { label: 'Assigned to Me', to: '/incidents?assigned=me', icon: UserCheck, roles: ['agent'] },
  { label: 'Report Incident', to: '/incidents/new', icon: CirclePlus, roles: ['admin', 'agent', 'reporter'] },
  { label: 'User Management', to: '/users', icon: Users, roles: ['admin'] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const isAssignedView = new URLSearchParams(location.search).get('assigned') === 'me';

  const { pathname } = location;
  const isActive = (to) => {
    if (to === '/incidents/new') return pathname === '/incidents/new';
    if (to === '/incidents?assigned=me') return pathname === '/incidents' && isAssignedView;
    if (to === '/incidents') {
      // Also highlight on /incidents/:id and /incidents/:id/edit
      return pathname.startsWith('/incidents') && pathname !== '/incidents/new' && !isAssignedView;
    }
    return pathname.startsWith(to);
  };

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out');
    navigate('/login');
  };

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  return (
    <>
      {/* Dark overlay behind the sidebar on small screens */}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link to="/dashboard" onClick={onClose}>
            <Logo />
          </Link>
          <button type="button" className="btn-icon lg:hidden" onClick={onClose} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {items.map(({ label, to, icon: Icon }) => {
            const active = isActive(to);
            return (
              <Link
                key={label}
                to={to}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-[18px] w-[18px] ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{ROLE_LABELS[user.role]}</p>
            </div>
            <button type="button" onClick={handleLogout} className="btn-icon" title="Log out" aria-label="Log out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
