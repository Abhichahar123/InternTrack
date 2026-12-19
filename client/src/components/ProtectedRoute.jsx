import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

// Wraps all pages that need a logged-in user.
// Not logged in -> redirect to /login (remembering where the user wanted to go).
export default function ProtectedRoute() {
  const { token, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader text="Checking your session..." />;
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // <Outlet /> renders whichever child route matched (Dashboard, Applications, ...).
  return <Outlet />;
}
