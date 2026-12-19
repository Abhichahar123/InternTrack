import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import ApplicationCard from '../components/ApplicationCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { STATUSES } from '../utils';

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState(''); // '' means all statuses
  const [searchInput, setSearchInput] = useState(''); // what is typed in the box
  const [search, setSearch] = useState(''); // what we actually search for
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // Wait until the user stops typing for 300 ms before searching (fewer requests).
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch the list whenever the status filter or search text changes.
  useEffect(() => {
    let ignore = false; // ignore a slow response that belongs to an older filter
    setLoading(true);
    setError('');
    api
      // Axios leaves out params that are undefined, so empty filters are not sent.
      .get('/applications', {
        params: { status: status || undefined, search: search || undefined },
      })
      .then((res) => {
        if (!ignore) setApplications(res.data.data);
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
  }, [status, search]);

  async function handleDelete(application) {
    const confirmed = window.confirm(
      `Delete your application to ${application.company}? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(application._id);
    setError('');
    try {
      await api.delete(`/applications/${application._id}`);
      // Remove it from the list without reloading everything.
      setApplications((current) => current.filter((a) => a._id !== application._id));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  function clearFilters() {
    setStatus('');
    setSearchInput('');
  }

  const hasFilters = Boolean(status || search);

  return (
    <section>
      <div className="page-header">
        <h1>My applications</h1>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Search by company..."
          aria-label="Search by company"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          maxLength={100}
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <Loader />
      ) : applications.length === 0 ? (
        <div className="empty-state">
          {hasFilters ? (
            <>
              <p>No applications match your filters.</p>
              <button type="button" className="btn btn-outline" onClick={clearFilters}>
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>You have not added any applications yet.</p>
              <Link to="/applications/new" className="btn btn-primary">
                Add your first application
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <p className="muted">
            Showing {applications.length} application{applications.length === 1 ? '' : 's'}
          </p>
          <div className="card-grid">
            {applications.map((application) => (
              <ApplicationCard
                key={application._id}
                application={application}
                onDelete={handleDelete}
                deleting={deletingId === application._id}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
