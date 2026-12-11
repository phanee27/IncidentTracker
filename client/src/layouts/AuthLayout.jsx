import { CircleCheck } from 'lucide-react';
import Logo from '../components/Logo';

const HIGHLIGHTS = [
  'Report IT issues in seconds',
  'Track every incident from Open to Closed',
  'Role-based access for admins, agents and reporters',
];

// Two-column layout for the Login and Register pages.
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-slate-900 p-12 lg:flex">
        <Logo light />
        <div>
          <h2 className="max-w-md text-3xl font-semibold tracking-tight text-white">
            Keep every IT incident visible, owned and resolved.
          </h2>
          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-slate-300">
                <CircleCheck className="h-5 w-5 text-indigo-400" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-slate-500">Incident Tracker</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
