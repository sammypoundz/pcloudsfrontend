// src/pages/SignInPage.tsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  FiGithub,
  FiLoader,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiArrowLeft,
  FiMail,
  FiRefreshCw,
} from "react-icons/fi";
import {
  useAuth,
  useToast,
  resendLoginOtp,
  forgotPassword,
  resetPassword,
} from "../shared";
import "../styles/auth.css";

type Mode = "credentials" | "loginOtp" | "forgotEmail" | "resetOtp" | "resetPassword";

const SignInPage = () => {
  const [mode, setMode] = useState<Mode>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);
  const [challengeId, setChallengeId] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Forgot / reset states
  const [forgotEmail, setForgotEmail] = useState("");
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [resetChallengeId, setResetChallengeId] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [isResetVerifying, setIsResetVerifying] = useState(false);
  const [resetResendLoading, setResetResendLoading] = useState(false);
  const [resetResendCooldown, setResetResendCooldown] = useState(0);
  const resetResendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  const { addToast } = useToast();
  const { loginWithEmail, verifyEmailLogin, loginWithGitHub } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // GitHub OAuth handoff: the callback redirects here with a pending login
  // OTP challenge instead of a token, so 2FA cannot be bypassed.
  useEffect(() => {
    const urlChallengeId = searchParams.get("challengeId");
    if (!urlChallengeId) return;
    setChallengeId(urlChallengeId);
    setVerificationEmail(searchParams.get("email") || "");
    setMode("loginOtp");
    // Strip the params so a refresh doesn't resurrect a stale challenge.
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (resendTimerRef.current) clearInterval(resendTimerRef.current);
      if (resetResendTimerRef.current) clearInterval(resetResendTimerRef.current);
    };
  }, []);

  const startResendTimer = (seconds: number) => {
    setResendCooldown(seconds);
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    resendTimerRef.current = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
  };

  const startResetResendTimer = (seconds: number) => {
    setResetResendCooldown(seconds);
    if (resetResendTimerRef.current) clearInterval(resetResendTimerRef.current);
    resetResendTimerRef.current = setInterval(() => {
      setResetResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsEmailLoading(true);
    try {
      const result = await loginWithEmail(email, password);
      if (result.requiresTwoFactor && result.challengeId) {
        setChallengeId(result.challengeId);
        setVerificationEmail(result.email || email);
        setPassword("");
        setVerificationCode("");
        setMode("loginOtp");
        startResendTimer(60);
        return;
      }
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

  const handleResendLoginOtp = async () => {
    if (!challengeId || resendCooldown > 0 || resendLoading) return;
    setError("");
    setResendLoading(true);
    try {
      const data = await resendLoginOtp(challengeId);
      setChallengeId(data.challengeId || challengeId);
      setVerificationEmail(data.email || verificationEmail);
      startResendTimer(60);
      addToast("success", "A new code has been sent");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to resend code";
      setError(message);
      addToast("error", message);
    } finally {
      setResendLoading(false);
    }
  };

  const handleVerifyEmailCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setError("");
    setIsVerifying(true);
    try {
      await verifyEmailLogin(challengeId, verificationCode);
      addToast("success", "Signed in successfully");
      navigate("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Verification failed";
      setError(message);
      addToast("error", message);
    } finally {
      setIsVerifying(false);
    }
  };

  const returnToCredentials = () => {
    setMode("credentials");
    setChallengeId("");
    setVerificationEmail("");
    setVerificationCode("");
    setError("");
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

  // ---------------- Forgot password ----------------
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsForgotLoading(true);
    try {
      const data = await forgotPassword(forgotEmail);
      setResetEmail(data.email || forgotEmail);
      setResetChallengeId(data.challengeId || "");
      if (data.challengeId) {
        setMode("resetOtp");
        startResetResendTimer(60);
      }
      addToast("success", data.message || "A reset code has been sent");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send reset code";
      setError(message);
      addToast("error", message);
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleResendResetOtp = async () => {
    if (!resetChallengeId || resetResendCooldown > 0 || resetResendLoading) return;
    setError("");
    setResetResendLoading(true);
    try {
      const data = await resendLoginOtp(resetChallengeId);
      setResetChallengeId(data.challengeId || resetChallengeId);
      setResetEmail(data.email || resetEmail);
      startResetResendTimer(60);
      addToast("success", "A new code has been sent");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to resend code";
      setError(message);
      addToast("error", message);
    } finally {
      setResetResendLoading(false);
    }
  };

  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetChallengeId || resetCode.length !== 6) return;
    setError("");
    setIsResetVerifying(true);
    try {
      // The code is verified server-side when the new password is submitted,
      // so we go straight to the password step and carry the code along.
      setMode("resetPassword");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Verification failed";
      setError(message);
      addToast("error", message);
    } finally {
      setIsResetVerifying(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setIsResetting(true);
    try {
      await resetPassword(resetChallengeId, resetCode, newPassword);
      addToast("success", "Your password has been reset successfully");
      setMode("credentials");
      setEmail("");
      setPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setResetCode("");
      setResetChallengeId("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to reset password";
      setError(message);
      addToast("error", message);
    } finally {
      setIsResetting(false);
    }
  };

  const goToForgot = () => {
    setMode("forgotEmail");
    setForgotEmail(email);
    setError("");
  };

  const backFromForgot = () => {
    setMode("credentials");
    setForgotEmail("");
    setResetEmail("");
    setResetChallengeId("");
    setResetCode("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  };

  const backFromReset = () => {
    setMode("credentials");
    setResetCode("");
    setResetChallengeId("");
    setResetEmail("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  };

  const heading: Record<Mode, { kicker: string; title: string }> = {
    credentials: { kicker: "Customer account", title: "Log in to PKLUSTERs" },
    loginOtp: { kicker: "Two-step verification", title: "Check your email" },
    forgotEmail: { kicker: "Password help", title: "Forgot your password?" },
    resetOtp: { kicker: "Password reset", title: "Check your email" },
    resetPassword: { kicker: "Password reset", title: "Set a new password" },
  };

  return (
    <main className="pc-auth">
      <div className="pc-auth-shell">
        <Link to="/" className="pc-auth-brand" aria-label="PKLUSTERs home">
          <span className="pc-auth-logo">P</span>
          <span>PKLUSTERs</span>
        </Link>

        <section className="pc-auth-card" aria-labelledby="signin-title">
          <div className="pc-auth-heading">
            <p>{heading[mode].kicker}</p>
            <h1 id="signin-title">{heading[mode].title}</h1>
          </div>

          {mode === "credentials" && (
            <>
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
            </>
          )}

          {mode === "loginOtp" && (
            <form onSubmit={handleVerifyEmailCode} className="pc-auth-form">
              <p className="text-sm text-gray-400">
                <FiMail className="inline mr-2" />
                Enter the 6-digit code sent to <strong>{verificationEmail}</strong>. It expires in 10 minutes.
              </p>
              <div className="pc-auth-field">
                <label htmlFor="signin-otp">Email verification code</label>
                <input
                  id="signin-otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  disabled={isVerifying}
                />
              </div>
              {error && <div className="pc-auth-error" role="alert">{error}</div>}
              <button type="submit" disabled={isVerifying || verificationCode.length !== 6} className="pc-auth-submit">
                {isVerifying ? <><FiLoader className="pc-auth-spinner" /> Verifying...</> : <>Verify and sign in <FiArrowRight /></>}
              </button>
              <div className="pc-auth-resend-row">
                {resendCooldown > 0 ? (
                  <span className="text-sm text-gray-500">
                    Resend code in {resendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendLoginOtp}
                    disabled={resendLoading}
                    className="text-sm text-gray-400 hover:text-white inline-flex items-center gap-1"
                  >
                    {resendLoading ? <FiLoader className="pc-auth-spinner" /> : <FiRefreshCw />}
                    {resendLoading ? "Sending..." : "Resend code"}
                  </button>
                )}
              </div>
              <button type="button" onClick={returnToCredentials} className="w-full mt-2 text-sm text-gray-400 hover:text-white">
                <FiArrowLeft className="inline mr-1" /> Back to sign in
              </button>
            </form>
          )}

          {mode === "forgotEmail" && (
            <form onSubmit={handleForgotPassword} className="pc-auth-form">
              <p className="text-sm text-gray-400">
                Enter the email linked to your account and we'll send you a 6-digit code to reset your password.
              </p>
              <div className="pc-auth-field">
                <label htmlFor="forgot-email">Email address</label>
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  autoComplete="email"
                  disabled={isForgotLoading}
                />
              </div>
              {error && <div className="pc-auth-error" role="alert">{error}</div>}
              <button
                type="submit"
                disabled={isForgotLoading}
                className="pc-auth-submit"
              >
                {isForgotLoading ? (
                  <><FiLoader className="pc-auth-spinner" /> Sending code...</>
                ) : (
                  <>Send reset code <FiArrowRight /></>
                )}
              </button>
              <button type="button" onClick={backFromForgot} className="w-full mt-2 text-sm text-gray-400 hover:text-white">
                <FiArrowLeft className="inline mr-1" /> Back to sign in
              </button>
            </form>
          )}

          {mode === "resetOtp" && (
            <form onSubmit={handleVerifyResetCode} className="pc-auth-form">
              <p className="text-sm text-gray-400">
                <FiMail className="inline mr-2" />
                Enter the 6-digit code sent to <strong>{resetEmail}</strong>. It expires in 10 minutes.
              </p>
              <div className="pc-auth-field">
                <label htmlFor="reset-otp">Password reset code</label>
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  disabled={isResetVerifying}
                />
              </div>
              {error && <div className="pc-auth-error" role="alert">{error}</div>}
              <button
                type="submit"
                disabled={isResetVerifying || resetCode.length !== 6}
                className="pc-auth-submit"
              >
                {isResetVerifying ? (
                  <><FiLoader className="pc-auth-spinner" /> Verifying...</>
                ) : (
                  <>Continue <FiArrowRight /></>
                )}
              </button>
              <div className="pc-auth-resend-row">
                {resetResendCooldown > 0 ? (
                  <span className="text-sm text-gray-500">
                    Resend code in {resetResendCooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendResetOtp}
                    disabled={resetResendLoading || !resetChallengeId}
                    className="text-sm text-gray-400 hover:text-white inline-flex items-center gap-1"
                  >
                    {resetResendLoading ? <FiLoader className="pc-auth-spinner" /> : <FiRefreshCw />}
                    {resetResendLoading ? "Sending..." : "Resend code"}
                  </button>
                )}
              </div>
              <button type="button" onClick={backFromReset} className="w-full mt-2 text-sm text-gray-400 hover:text-white">
                <FiArrowLeft className="inline mr-1" /> Back to sign in
              </button>
            </form>
          )}

          {mode === "resetPassword" && (
            <form onSubmit={handleResetPassword} className="pc-auth-form">
              <p className="text-sm text-gray-400">
                Using the code sent to <strong>{resetEmail}</strong>. Choose a new password for your account.
              </p>
              <div className="pc-auth-field">
                <div className="pc-auth-label-row">
                  <label htmlFor="new-password">New password</label>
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
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={isResetting}
                />
              </div>
              <div className="pc-auth-field">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input
                  id="confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Repeat your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={isResetting}
                />
              </div>
              {error && <div className="pc-auth-error" role="alert">{error}</div>}
              <button
                type="submit"
                disabled={isResetting}
                className="pc-auth-submit"
              >
                {isResetting ? (
                  <><FiLoader className="pc-auth-spinner" /> Resetting...</>
                ) : (
                  <>Reset password <FiArrowRight /></>
                )}
              </button>
              <button type="button" onClick={backFromReset} className="w-full mt-2 text-sm text-gray-400 hover:text-white">
                <FiArrowLeft className="inline mr-1" /> Back to sign in
              </button>
            </form>
          )}

          {mode === "credentials" && (
            <>
              <p className="pc-auth-forgot">
                <button type="button" onClick={goToForgot} className="text-sm text-gray-400 hover:text-white">
                  Forgot password?
                </button>
              </p>
              <p className="pc-auth-switch">
                New to PKLUSTERs? <Link to="/signup">Create an account</Link>
              </p>
            </>
          )}
        </section>

        <p className="pc-auth-terms">
          By continuing, you agree to PKLUSTERs Terms of Service and Privacy Policy.
        </p>
      </div>
    </main>
  );
};

export default SignInPage;
