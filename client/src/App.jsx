import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Applications from './pages/Applications';
import ApplicationForm from './pages/ApplicationForm';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container main">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Everything inside here requires a logged-in user */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/applications" element={<Applications />} />
            {/* Different `key`s make React start with a fresh form when switching add <-> edit */}
            <Route path="/applications/new" element={<ApplicationForm key="new" />} />
            <Route path="/applications/:id/edit" element={<ApplicationForm key="edit" />} />
          </Route>

          {/* Any other URL goes to the dashboard (which sends logged-out users to /login) */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </>
  );
}
