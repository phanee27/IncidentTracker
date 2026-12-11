import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { Spinner } from '../components/Loader';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import { getErrorMessage } from '../utils/formatters';

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const FIELDS = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError('');
  };

  // Same rules as the backend (express-validator in authRoutes.js).
  const validate = () => {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Name must be at least 2 characters';
    if (!EMAIL_PATTERN.test(form.email.trim())) found.email = 'Please enter a valid email';
    if (form.password.length < 8) found.password = 'Password must be at least 8 characters';
    else if (new TextEncoder().encode(form.password).length > 72) {
      found.password = 'Password cannot be longer than 72 characters';
    }
    if (form.confirmPassword !== form.password) found.confirmPassword = 'Passwords do not match';
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      toast.success('Your account has been created');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      // Show field errors from the API next to the matching input.
      const apiErrors = error.response?.data?.errors;
      if (apiErrors) {
        setErrors(Object.fromEntries(apiErrors.map((err) => [err.field, err.message])));
      } else if (error.response?.status === 409) {
        setErrors({ email: error.response.data.message });
      } else {
        setServerError(getErrorMessage(error));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="New accounts can report incidents and track their progress.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {serverError}
          </div>
        )}

        {FIELDS.map(({ name, label, type, autoComplete, hint }) => (
          <div key={name}>
            <label htmlFor={name} className="label">
              {label}
            </label>
            <input
              id={name}
              name={name}
              type={type}
              autoComplete={autoComplete}
              className={`input ${errors[name] ? 'input-error' : ''}`}
              value={form[name]}
              onChange={handleChange}
              aria-invalid={Boolean(errors[name])}
            />
            {errors[name] ? (
              <p className="field-error">{errors[name]}</p>
            ) : (
              hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
            )}
          </div>
        ))}

        <button type="submit" className="btn btn-primary w-full py-2.5" disabled={submitting}>
          {submitting && <Spinner />}
          Create account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
