import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { registerRequest } from "../api/auth";
import { getErrorMessage } from "../api/api";
import { useAuth } from "../context/AuthContext";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// These rules match the backend RegisterDto (name up to 100, password 8–72 characters).
function validate({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!name.trim()) errors.name = "Name is required.";
  else if (name.trim().length > 100) errors.name = "Name must be 100 characters or fewer.";

  if (!email.trim()) errors.email = "Email is required.";
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = "Enter a valid email address.";

  if (!password) errors.password = "Password is required.";
  else if (password.length < 8) errors.password = "Password must be at least 8 characters.";
  else if (password.length > 72) errors.password = "Password must be 72 characters or fewer.";

  if (!confirmPassword) errors.confirmPassword = "Please confirm your password.";
  else if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match.";

  return errors;
}

export default function RegisterPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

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
      // Only the fields the backend expects are sent (confirmPassword stays in the browser).
      const data = await registerRequest({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      if (data.access_token) {
        // If the API ever returns a token on registration, log the user straight in.
        login(data.access_token, data.user);
        navigate("/", { replace: true });
      } else {
        // The current API returns { message, user } only, so send the user to the login page.
        navigate("/login", {
          replace: true,
          state: { message: "Account created! Please log in.", email: form.email.trim() },
        });
      }
    } catch (error) {
      setApiError(getErrorMessage(error));
      setLoading(false);
    }
  }

  function field(name, label, type, autoComplete) {
    return (
      <div className="mb-3">
        <label className="form-label" htmlFor={`register-${name}`}>{label}</label>
        <input
          id={`register-${name}`}
          name={name}
          type={type}
          autoComplete={autoComplete}
          className={`form-control ${errors[name] ? "is-invalid" : ""}`}
          value={form[name]}
          onChange={handleChange}
          disabled={loading}
        />
        {errors[name] && <div className="invalid-feedback">{errors[name]}</div>}
      </div>
    );
  }

  return (
    <main className="container page-wrap">
      <div className="form-card">
        <p className="eyebrow">JOIN THE LIBRARY</p>
        <h1 className="form-title">Create an account</h1>
        <p className="form-subtitle">Register to book study spaces and request books.</p>

        {apiError && <div className="alert alert-danger" role="alert">{apiError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {field("name", "Full name", "text", "name")}
          {field("email", "Email", "email", "email")}
          {field("password", "Password (8+ characters)", "password", "new-password")}
          {field("confirmPassword", "Confirm password", "password", "new-password")}

          <button type="submit" className="btn btn-dark-green w-100 mt-2" disabled={loading}>
            {loading ? "Creating account…" : "Register"}
          </button>
        </form>

        <p className="form-footer">
          Already have an account? <Link className="text-link" to="/login">Log in</Link>
        </p>
      </div>
    </main>
  );
}
