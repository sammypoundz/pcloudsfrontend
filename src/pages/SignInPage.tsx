// src/pages/SignInPage.tsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiGithub,
  FiLoader,
  FiEye,
  FiEyeOff,
  FiArrowRight,
} from "react-icons/fi";
import { useAuth, useToast } from "../shared";
import "../styles/auth.css";

const SignInPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);
  const { loginWithEmail, loginWithGitHub } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsEmailLoading(true);
    try {
      await loginWithEmail(email, password);
      addToast("success", "Signed in successfully");
      navigate("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid email or password";
      setError(message);
      addToast("error", message);
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleGitHub = async () => {
    setIsGitHubLoading(true);
    try {
      await loginWithGitHub();
    } catch (err) {
      setError(err instanceof Error ? err.message : "GitHub login failed");
      addToast("error", "GitHub login failed");
      setIsGitHubLoading(false);
    }
  };

  return (
    <main className="pc-auth">
      <div className="pc-auth-shell">
        <Link to="/" className="pc-auth-brand" aria-label="PClouds home">
          <span className="pc-auth-logo">P</span>
          <span>PClouds</span>
        </Link>

        <section className="pc-auth-card" aria-labelledby="signin-title">
          <div className="pc-auth-heading">
            <p>Customer account</p>
            <h1 id="signin-title">Log in to PClouds</h1>
          </div>

          <button
            type="button"
            onClick={handleGitHub}
            disabled={isGitHubLoading || isEmailLoading}
            className="pc-auth-provider"
          >
            {isGitHubLoading ? <FiLoader className="pc-auth-spinner" /> : <FiGithub />}
            Continue with GitHub
          </button>

          <div className="pc-auth-divider"><span>or continue with email</span></div>

          <form onSubmit={handleSubmit} className="pc-auth-form">
            <div className="pc-auth-field">
              <label htmlFor="signin-email">Email address</label>
              <input
                id="signin-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                disabled={isEmailLoading || isGitHubLoading}
              />
            </div>

            <div className="pc-auth-field">
              <div className="pc-auth-label-row">
                <label htmlFor="signin-password">Password</label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="signin-password"
                type={showPassword ? "text" : "password"}
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                disabled={isEmailLoading || isGitHubLoading}
              />
            </div>

            {error && <div className="pc-auth-error" role="alert">{error}</div>}

            <button
              type="submit"
              disabled={isEmailLoading || isGitHubLoading}
              className="pc-auth-submit"
            >
              {isEmailLoading ? (
                <><FiLoader className="pc-auth-spinner" /> Signing in...</>
              ) : (
                <>Continue <FiArrowRight /></>
              )}
            </button>
          </form>

          <p className="pc-auth-switch">
            New to PClouds? <Link to="/signup">Create an account</Link>
          </p>
        </section>

        <p className="pc-auth-terms">
          By continuing, you agree to PClouds Terms of Service and Privacy Policy.
        </p>
      </div>
    </main>
  );
};

export default SignInPage;
