import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { PageLoader } from './Loader';

// Login and Register pages: logged-in users are sent to their dashboard.
export default function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader fullScreen />;
  if (user) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
