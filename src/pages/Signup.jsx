import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/config";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setLoading(true);

    try {
      await signup(email, password, name);
      // Firebase auto-logs in after signup — sign out so user must login manually
      await signOut(auth);
      navigate("/login");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please login.");
      } else {
        setError("Could not create account. Please try again.");
      }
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
          <p>Your personal finance companion.</p>
          <div className="panel-features">
            <div className="panel-feature">
              <i className="fa-solid fa-plus-circle"></i>
              <span>Add Income & Expenses</span>
            </div>
            <div className="panel-feature">
              <i className="fa-solid fa-filter"></i>
              <span>Filter by Category & Date</span>
            </div>
            <div className="panel-feature">
              <i className="fa-solid fa-cloud"></i>
              <span>Data Saved in Cloud</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-form-side">
        <div className="auth-card">
          <div className="auth-card-header">
            <h2>Create Account</h2>
            <p>Sign up to start tracking your finances</p>
          </div>

          {error && (
            <div className="alert alert-error">
              <i className="fa-solid fa-circle-exclamation"></i>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Name */}
            <div className="form-group">
              <label htmlFor="name">
                <i className="fa-solid fa-user"></i> Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Ali Hassan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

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
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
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
                  <i className="fa-solid fa-spinner fa-spin"></i> Creating account...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-user-plus"></i> Create Account
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">
              Login here <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
