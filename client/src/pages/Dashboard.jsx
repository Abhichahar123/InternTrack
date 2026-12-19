import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import StatusBadge from '../components/StatusBadge';
import { STATUSES, daysUntil, deadlineLabel, formatDate } from '../utils';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the counts and upcoming deadlines once, when the page opens.
  useEffect(() => {
    let ignore = false; // avoids updating state if the page was left before the response
    api
      .get('/applications/stats')
      .then((res) => {
        if (!ignore) setStats(res.data.data);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) return <Loader text="Loading your dashboard..." />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          {user && <p className="muted">Here is how your search is going, {user.name}.</p>}
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-total">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total</span>
        </div>
        {STATUSES.map((status) => (
          <div key={status} className={`stat-card stat-${status.toLowerCase()}`}>
            <span className="stat-value">{stats.byStatus[status]}</span>
            <span className="stat-label">{status}</span>
          </div>
        ))}
      </div>

      <h2 className="section-title">Upcoming deadlines (next 7 days)</h2>

      {stats.upcomingDeadlines.length === 0 ? (
        <div className="empty-state">
          <p>No deadlines in the next 7 days.</p>
          {stats.total === 0 && (
            <Link to="/applications/new" className="btn btn-primary">
              Add your first application
            </Link>
          )}
        </div>
      ) : (
        <ul className="deadline-list">
          {stats.upcomingDeadlines.map((app) => (
            // Deadlines in the next 2 days get the stronger "urgent" highlight.
            <li
              key={app._id}
              className={`deadline-item ${daysUntil(app.deadline) <= 2 ? 'deadline-urgent' : ''}`}
            >
              <div className="deadline-main">
                <strong>{app.company}</strong>
                <span className="muted">{app.role}</span>
              </div>
              <StatusBadge status={app.status} />
              <div className="deadline-when">
                <span className="deadline-label">{deadlineLabel(app.deadline)}</span>
                <span className="muted">{formatDate(app.deadline)}</span>
              </div>
              <Link to={`/applications/${app._id}/edit`} className="btn btn-outline btn-small">
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
