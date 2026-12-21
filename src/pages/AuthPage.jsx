import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../lib/api.js";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, login, register, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <p className="page-message" role="status">Checking your account…</p>;
  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/orders"} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const signedInUser = isRegister
        ? await register({ name, email, password })
        : await login({ email, password });
      const destination =
        location.state?.from?.pathname ||
        (signedInUser.role === "admin" ? "/admin" : "/orders");
      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="account-page page-width">
      <section className="account-card">
        <p className="eyebrow">{isRegister ? "A good place to start" : "Welcome back"}</p>
        <h1>{isRegister ? "Make yourself at home." : "Good to see you again."}</h1>
        <p className="account-intro">
          {isRegister
            ? "Create an account to keep your bag and orders close."
            : "Sign in to pick up where you left off."}
        </p>
        <form className="account-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Your name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              minLength={isRegister ? 8 : undefined}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {isRegister && <span className="field-hint">At least 8 characters.</span>}
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark account-submit" type="submit" disabled={submitting}>
            {submitting ? "One moment…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="account-switch">
          {isRegister ? "Already have an account?" : "New around here?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </section>
    </main>
  );
}
