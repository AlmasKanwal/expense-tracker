import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/dashboard"); // go to dashboard after login
    } catch (err) {
      setError("Wrong email or password. Please try again.");
    }

    setLoading(false);
  }

  return (
    <div className="auth-page">
      {/* Left decorative panel */}
      <div className="auth-panel">
        <div className="auth-panel-content">
          <div className="panel-logo">
            <i className="fa-solid fa-wallet"></i>
          </div>
          <h1>FinanceNinja</h1>
          <p>Track every rupee. Master your money.</p>
          <div className="panel-features">
            <div className="panel-feature">
              <i className="fa-solid fa-chart-line"></i>
              <span>Track Income & Expenses</span>
            </div>
            <div className="panel-feature">
              <i className="fa-solid fa-shield-halved"></i>
              <span>Secure & Private Data</span>
            </div>
            <div className="panel-feature">
              <i className="fa-solid fa-mobile-screen"></i>
              <span>Works on All Devices</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-card-header">
            <h2>Welcome back!</h2>
            <p>Login to your account to continue</p>
          </div>

          {error && (
            <div className="alert alert-error">
              <i className="fa-solid fa-circle-exclamation"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div className="form-group">
              <label htmlFor="email">
                <i className="fa-solid fa-envelope"></i> Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="password">
                <i className="fa-solid fa-lock"></i> Password
              </label>
              <div className="input-with-icon">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="toggle-pass"
                  onClick={() => setShowPass(!showPass)}
                  tabIndex={-1}
                >
                  <i className={`fa-solid ${showPass ? "fa-eye-slash" : "fa-eye"}`}></i>
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Logging in...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-right-to-bracket"></i> Login
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{" "}
            <Link to="/signup">
              Create one free <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
