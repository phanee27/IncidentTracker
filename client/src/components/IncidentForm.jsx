import { useState } from 'react';
import { Spinner } from './Loader';
import { CATEGORIES, NEXT_STATUS, PRIORITIES } from '../utils/constants';

// Shared by the Create and Edit pages.
// `editableFields` decides which inputs are shown (it depends on the user's role).
export default function IncidentForm({
  initialValues,
  editableFields,
  agents = [],
  currentStatus,
  submitLabel,
  submitting,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState({
    title: '',
    description: '',
    category: '',
    priority: 'Medium',
    status: 'Open',
    assignedTo: '',
    resolutionNotes: '',
    ...initialValues,
  });
  const [errors, setErrors] = useState({});

  const can = (field) => editableFields.includes(field);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const found = {};
    if (can('title') && !values.title.trim()) found.title = 'Title is required';
    if (can('description') && !values.description.trim()) found.description = 'Description is required';
    if (can('category') && !values.category) found.category = 'Please choose a category';
    // Same rule as the backend: Resolved and Closed incidents need notes.
    const needsNotes = ['Resolved', 'Closed'].includes(values.status);
    if (can('resolutionNotes') && needsNotes && !values.resolutionNotes.trim()) {
      found.resolutionNotes = 'Resolution notes are required for resolved and closed incidents';
    }
    return found;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Send only the fields this role is allowed to change.
    const payload = Object.fromEntries(editableFields.map((field) => [field, values[field]]));
    if ('assignedTo' in payload && !payload.assignedTo) payload.assignedTo = null;
    onSubmit(payload);
  };

  // A status can stay the same or move one step forward.
  const statusOptions = [currentStatus, NEXT_STATUS[currentStatus]].filter(Boolean);

  const inputClass = (field) => `input ${errors[field] ? 'input-error' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="card">
      <div className="space-y-5 p-6">
        {can('title') && (
          <div>
            <label htmlFor="title" className="label">
              Incident title
            </label>
            <input
              id="title"
              name="title"
              className={inputClass('title')}
              value={values.title}
              onChange={handleChange}
              maxLength={120}
              placeholder="e.g. Unable to connect to the office VPN"
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>
        )}

        {can('description') && (
          <div>
            <label htmlFor="description" className="label">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              className={inputClass('description')}
              value={values.description}
              onChange={handleChange}
              maxLength={2000}
              placeholder="What happened? Include any error messages and the steps to reproduce it."
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {can('category') && (
            <div>
              <label htmlFor="category" className="label">
                Category
              </label>
              <select
                id="category"
                name="category"
                className={inputClass('category')}
                value={values.category}
                onChange={handleChange}
                aria-invalid={Boolean(errors.category)}
              >
                <option value="" disabled>
                  Select a category
                </option>
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
              {errors.category && <p className="field-error">{errors.category}</p>}
            </div>
          )}

          {can('priority') && (
            <div>
              <label htmlFor="priority" className="label">
                Priority
              </label>
              <select id="priority" name="priority" className="input" value={values.priority} onChange={handleChange}>
                {PRIORITIES.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </select>
            </div>
          )}

          {can('status') && (
            <div>
              <label htmlFor="status" className="label">
                Status
              </label>
              <select id="status" name="status" className="input" value={values.status} onChange={handleChange}>
                {statusOptions.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-500">Open → In Progress → Resolved → Closed</p>
            </div>
          )}

          {can('assignedTo') && (
            <div>
              <label htmlFor="assignedTo" className="label">
                Assigned agent
              </label>
              <select
                id="assignedTo"
                name="assignedTo"
                className="input"
                value={values.assignedTo}
                onChange={handleChange}
              >
                <option value="">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent._id} value={agent._id}>
                    {agent.name} ({agent.email})
                  </option>
                ))}
              </select>
              {agents.length === 0 && (
                <p className="mt-1.5 text-xs text-slate-500">
                  No support agents yet. Promote a user on the Users page.
                </p>
              )}
            </div>
          )}
        </div>

        {can('resolutionNotes') && (
          <div>
            <label htmlFor="resolutionNotes" className="label">
              Resolution notes
            </label>
            <textarea
              id="resolutionNotes"
              name="resolutionNotes"
              rows={4}
              className={inputClass('resolutionNotes')}
              value={values.resolutionNotes}
              onChange={handleChange}
              maxLength={2000}
              placeholder="What was done to fix the issue? Required when resolving."
              aria-invalid={Boolean(errors.resolutionNotes)}
            />
            {errors.resolutionNotes && <p className="field-error">{errors.resolutionNotes}</p>}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <Spinner />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
