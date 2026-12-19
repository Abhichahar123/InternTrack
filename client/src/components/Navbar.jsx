import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={token ? '/dashboard' : '/login'} className="brand">
          InternTrack
        </Link>

        {token ? (
          <nav className="nav-links">
            <NavLink to="/dashboard">Dashboard</NavLink>
            {/* `end` so this link is not also "active" on /applications/new */}
            <NavLink to="/applications" end>
              Applications
            </NavLink>
            <NavLink to="/applications/new">+ Add</NavLink>
            {user && <span className="nav-user">Hi, {user.name}</span>}
            <button type="button" className="btn btn-outline btn-small" onClick={handleLogout}>
              Logout
            </button>
          </nav>
        ) : (
          <nav className="nav-links">
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
