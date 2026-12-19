import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { STATUSES, isValidUrl, toDateInputValue } from '../utils';

const EMPTY_FORM = {
  company: '',
  role: '',
  status: 'Applied',
  jobLink: '',
  appliedDate: '',
  deadline: '',
  notes: '',
};

// Same rules as the backend validators.
function validate(form) {
  const errors = {};
  const company = form.company.trim();
  const role = form.role.trim();
  const jobLink = form.jobLink.trim();

  if (!company) errors.company = 'Company is required';
  else if (company.length > 100) errors.company = 'Company cannot exceed 100 characters';

  if (!role) errors.role = 'Role is required';
  else if (role.length > 100) errors.role = 'Role cannot exceed 100 characters';

  if (!STATUSES.includes(form.status)) errors.status = 'Please choose a valid status';

  if (jobLink && !isValidUrl(jobLink)) {
    errors.jobLink = 'Job link must be a valid URL starting with http:// or https://';
  }

  if (form.notes.trim().length > 500) errors.notes = 'Notes cannot exceed 500 characters';

  return errors;
}

// Convert form values into the JSON body the API expects.
function buildPayload(form) {
  const payload = {
    company: form.company.trim(),
    role: form.role.trim(),
    status: form.status,
    jobLink: form.jobLink.trim(),
    deadline: form.deadline || null, // null clears a deadline that was saved before
    notes: form.notes.trim(),
  };
  // Only send appliedDate if one was picked; on create the server then defaults to today.
  if (form.appliedDate) payload.appliedDate = form.appliedDate;
  return payload;
}

// One form for both "add" (/applications/new) and "edit" (/applications/:id/edit).
export default function ApplicationForm() {
  const { id } = useParams(); // undefined when adding
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEdit); // only need to load when editing
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // In edit mode, load the existing application into the form.
  useEffect(() => {
    if (!id) return;
    let ignore = false;
    api
      .get(`/applications/${id}`)
      .then((res) => {
        if (ignore) return;
        const app = res.data.data;
        setForm({
          company: app.company,
          role: app.role,
          status: app.status,
          jobLink: app.jobLink || '',
          appliedDate: toDateInputValue(app.appliedDate),
          deadline: toDateInputValue(app.deadline),
          notes: app.notes || '',
        });
      })
      .catch((err) => {
        if (!ignore) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      const payload = buildPayload(form);
      if (isEdit) {
        await api.put(`/applications/${id}`, payload);
      } else {
        await api.post('/applications', payload);
      }
      navigate('/applications');
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  if (loading) return <Loader />;

  if (loadError) {
    return (
      <div className="form-page">
        <ErrorMessage message={loadError} />
        <Link to="/applications" className="link">
          ← Back to applications
        </Link>
      </div>
    );
  }

  return (
    <div className="form-page">
      <form className="card form-card" onSubmit={handleSubmit} noValidate>
        <h1>{isEdit ? 'Edit application' : 'Add application'}</h1>

        <ErrorMessage message={serverError} />

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="company">Company *</label>
            <input
              id="company"
              name="company"
              value={form.company}
              onChange={handleChange}
              maxLength={100}
            />
            {errors.company && <p className="field-error">{errors.company}</p>}
          </div>
          <div className="form-field">
            <label htmlFor="role">Role *</label>
            <input
              id="role"
              name="role"
              value={form.role}
              onChange={handleChange}
              maxLength={100}
            />
            {errors.role && <p className="field-error">{errors.role}</p>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" value={form.status} onChange={handleChange}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.status && <p className="field-error">{errors.status}</p>}
          </div>
          <div className="form-field">
            <label htmlFor="jobLink">Job link</label>
            <input
              id="jobLink"
              name="jobLink"
              type="url"
              placeholder="https://..."
              value={form.jobLink}
              onChange={handleChange}
            />
            {errors.jobLink && <p className="field-error">{errors.jobLink}</p>}
          </div>
        </div>

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="appliedDate">Applied date</label>
            <input
              id="appliedDate"
              name="appliedDate"
              type="date"
              value={form.appliedDate}
              onChange={handleChange}
            />
            {!isEdit && <p className="field-hint">Leave empty to use today.</p>}
          </div>
          <div className="form-field">
            <label htmlFor="deadline">Deadline</label>
            <input
              id="deadline"
              name="deadline"
              type="date"
              value={form.deadline}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            value={form.notes}
            onChange={handleChange}
            maxLength={500}
          />
          <p className={errors.notes ? 'field-error' : 'field-hint'}>
            {errors.notes || `${form.notes.length}/500 characters`}
          </p>
        </div>

        <div className="form-actions">
          <Link to="/applications" className="btn btn-outline">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </div>
  );
}
