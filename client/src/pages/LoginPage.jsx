import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { loginRequest } from "../api/auth";
import { getErrorMessage } from "../api/api";
import { useAuth } from "../context/AuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required.";
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  return errors;
}

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Where to go after login: the page the user tried to open, or the home page.
  const redirectTo = location.state?.from?.pathname || "/";
  // Shown after a successful registration.
  const registeredMessage = location.state?.message || "";

  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={redirectTo} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setApiError("");

    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);
    try {
      const data = await loginRequest({ email: form.email.trim(), password: form.password });
      // The API answers with { access_token, user }.
      login(data.access_token, data.user);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <main className="container page-wrap">
      <div className="form-card">
        <p className="eyebrow">WELCOME BACK</p>
        <h1 className="form-title">Log in</h1>
        <p className="form-subtitle">Sign in to book study spaces and manage your account.</p>

        {registeredMessage && <div className="alert alert-success" role="status">{registeredMessage}</div>}
        {location.state?.from && !registeredMessage && (
          <div className="alert alert-info" role="status">Please log in to open that page.</div>
        )}
        {apiError && <div className="alert alert-danger" role="alert">{apiError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label className="form-label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`form-control ${errors.email ? "is-invalid" : ""}`}
              value={form.email}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>

          <div className="mb-4">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={`form-control ${errors.password ? "is-invalid" : ""}`}
              value={form.password}
              onChange={handleChange}
              disabled={loading}
            />
            {errors.password && <div className="invalid-feedback">{errors.password}</div>}
          </div>

          <button type="submit" className="btn btn-dark-green w-100" disabled={loading}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="form-footer">
          New to OpenShelf? <Link className="text-link" to="/register">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
