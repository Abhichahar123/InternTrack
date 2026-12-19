import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { daysUntil, deadlineLabel, formatDate } from '../utils';

// One application in the list, with Edit and Delete actions.
export default function ApplicationCard({ application, onDelete, deleting }) {
  const { _id, company, role, status, jobLink, appliedDate, deadline, notes } = application;

  // Highlight deadlines that are today or within the next 7 days.
  const days = deadline ? daysUntil(deadline) : null;
  const isDueSoon = days !== null && days >= 0 && days <= 7;

  return (
    <article className="card application-card">
      <div className="card-header">
        <div>
          <h3 className="card-title">{company}</h3>
          <p className="card-subtitle">{role}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <dl className="card-details">
        <div>
          <dt>Applied</dt>
          <dd>{formatDate(appliedDate)}</dd>
        </div>
        {deadline && (
          <div>
            <dt>Deadline</dt>
            <dd className={isDueSoon ? 'text-warning' : ''}>
              {formatDate(deadline)}
              {isDueSoon && ` (${deadlineLabel(deadline)})`}
            </dd>
          </div>
        )}
      </dl>

      {notes && <p className="card-notes">{notes}</p>}

      <div className="card-actions">
        {jobLink && (
          // rel="noopener noreferrer" stops the opened page from controlling this tab
          <a href={jobLink} target="_blank" rel="noopener noreferrer" className="link">
            Job posting ↗
          </a>
        )}
        <div className="card-buttons">
          <Link to={`/applications/${_id}/edit`} className="btn btn-outline btn-small">
            Edit
          </Link>
          <button
            type="button"
            className="btn btn-danger btn-small"
            onClick={() => onDelete(application)}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  );
}
