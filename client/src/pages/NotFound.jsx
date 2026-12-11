import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo';
import useAuth from '../hooks/useAuth';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo />
      <p className="mt-10 text-sm font-semibold text-indigo-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-3 max-w-sm text-sm text-slate-500">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to={user ? '/dashboard' : '/login'} className="btn btn-primary mt-8">
        <ArrowLeft className="h-4 w-4" />
        {user ? 'Back to dashboard' : 'Go to sign in'}
      </Link>
    </div>
  );
}
