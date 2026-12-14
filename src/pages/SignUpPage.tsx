// src/pages/SignUpPage.tsx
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

const SignUpPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);
  const { signupWithEmail, loginWithGitHub } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      const msg = "Password must be at least 8 characters";
      setError(msg);
      addToast("error", msg);
      return;
    }
    setIsEmailLoading(true);
    try {
      await signupWithEmail(email, password, name);
      addToast("success", "Account created successfully");
      navigate("/onboarding");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Signup failed. Please try again.";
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
      setError(err instanceof Error ? err.message : "GitHub signup failed");
      addToast("error", "GitHub signup failed");
      setIsGitHubLoading(false);
    }
  };

  return (
    <main className="pc-auth">
      <div className="pc-auth-shell">
        <Link to="/" className="pc-auth-brand" aria-label="PKLUSTERs home">
          <span className="pc-auth-logo">P</span>
          <span>PKLUSTERs</span>
        </Link>

        <section className="pc-auth-card" aria-labelledby="signup-title">
          <div className="pc-auth-heading">
            <p>Customer account</p>
            <h1 id="signup-title">Create a PKLUSTERs account</h1>
          </div>

          <button
            type="button"
            onClick={handleGitHub}
            disabled={isGitHubLoading || isEmailLoading}
            className="pc-auth-provider"
          >
            {isGitHubLoading ? (
              <FiLoader className="pc-auth-spinner" />
            ) : (
              <FiGithub />
            )}
            Continue with GitHub
          </button>

          <div className="pc-auth-divider"><span>or continue with email</span></div>

          <form onSubmit={handleSubmit} className="pc-auth-form">
            <div className="pc-auth-field">
              <label htmlFor="signup-name">Full name</label>
              <input
                id="signup-name"
                type="text"
                placeholder="Ada Lovelace"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
                disabled={isEmailLoading || isGitHubLoading}
              />
            </div>

            <div className="pc-auth-field">
              <label htmlFor="signup-email">Email address</label>
              <input
                id="signup-email"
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
                <label htmlFor="signup-password">Password</label>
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
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
                disabled={isEmailLoading || isGitHubLoading}
              />
            </div>

            {error && (
              <div className="pc-auth-error" role="alert">{error}</div>
            )}

            <button
              type="submit"
              disabled={isEmailLoading || isGitHubLoading}
              className="pc-auth-submit"
            >
              {isEmailLoading ? (
                <>
                  <FiLoader className="pc-auth-spinner" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account <FiArrowRight />
                </>
              )}
            </button>
          </form>

          <p className="pc-auth-switch">
            Already have an account? <Link to="/signin">Sign in</Link>
          </p>
        </section>

        <p className="pc-auth-terms">
          By continuing, you agree to PKLUSTERs Terms of Service and Privacy Policy.
        </p>
      </div>
    </main>
  );
};

export default SignUpPage;
