import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiLock,
  FiRefreshCw,
  FiShield,
  FiUnlock,
} from "react-icons/fi";
import { apiRequest, useAuth, useToast } from "../shared";

interface SecurityEvent {
  _id: string;
  event: string;
  ip: string;
  userAgent: string;
  createdAt: string;
}

interface SecurityStatus {
  twoFactorEnabled: boolean;
  events: SecurityEvent[];
}

const eventLabels: Record<string, string> = {
  signin_success: "Successful sign-in",
  signin_failed: "Failed password attempt",
  signin_otp_sent: "Sign-in verification code sent",
  signin_otp_failed: "Failed sign-in verification",
  two_factor_otp_sent: "Security verification code sent",
  two_factor_otp_failed: "Failed security verification",
  two_factor_enabled: "Two-factor authentication enabled",
  two_factor_disabled: "Two-factor authentication disabled",
};

const SecurityPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [status, setStatus] = useState<SecurityStatus | null>(null);
  const [loadError, setLoadError] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [challengeEmail, setChallengeEmail] = useState("");
  const [code, setCode] = useState("");
  const [requestedAction, setRequestedAction] = useState<"enable" | "disable" | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestingCode, setRequestingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const canUseEmailOtp = user?.provider === "email";

  const loadSecurity = useCallback(async () => {
    try {
      const data = await apiRequest("/auth/security");
      setStatus(data);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load security settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/auth/security")
      .then((data) => {
        if (!active) return;
        setStatus(data);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Unable to load security settings");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const startVerification = async () => {
    const action = status?.twoFactorEnabled ? "disable" : "enable";
    setRequestingCode(true);
    setLoadError("");
    try {
      const data = await apiRequest("/auth/security/two-factor/challenge", {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      setChallengeId(data.challengeId);
      setChallengeEmail(data.email || user?.email || "");
      setRequestedAction(action);
      setCode("");
      addToast("success", `Verification code sent to ${data.email || user?.email}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send a verification code";
      setLoadError(message);
      addToast("error", message);
    } finally {
      setRequestingCode(false);
    }
  };

  const verifyChange = async (event: FormEvent) => {
    event.preventDefault();
    if (!challengeId) return;
    setVerifyingCode(true);
    setLoadError("");
    try {
      await apiRequest("/auth/security/two-factor/verify", {
        method: "POST",
        body: JSON.stringify({ challengeId, code }),
      });
      setChallengeId("");
      setChallengeEmail("");
      setRequestedAction(null);
      setCode("");
      await loadSecurity();
      addToast("success", "Two-factor authentication updated");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Verification failed";
      setLoadError(message);
      addToast("error", message);
    } finally {
      setVerifyingCode(false);
    }
  };

  const cancelVerification = () => {
    setChallengeId("");
    setChallengeEmail("");
    setRequestedAction(null);
    setCode("");
    setLoadError("");
  };

  return (
    <div className="pc-page pc-security-page">
      <header className="pc-welcome">
        <div>
          <p className="pc-eyebrow">Account</p>
          <h2>Security</h2>
          <p>Protect your account and review recent sign-in activity.</p>
        </div>
        <button className="pc-button" onClick={() => void loadSecurity()} disabled={loading}>
          <FiRefreshCw /> Refresh activity
        </button>
      </header>

      <section className="pc-panel pc-security-card">
        <div className="pc-security-card-icon"><FiShield /></div>
        <div className="pc-security-card-content">
          <div className="pc-security-card-title">
            <div>
              <p className="pc-eyebrow">Sign-in protection</p>
              <h3>Email two-factor authentication</h3>
            </div>
            {!loading && status && (
              <span className={`pc-security-pill ${status?.twoFactorEnabled ? "is-enabled" : ""}`}>
                {status?.twoFactorEnabled ? "Enabled" : "Disabled"}
              </span>
            )}
          </div>
          <p>
            Require a one-time email code after your password when signing in with email.
            Codes expire after 10 minutes.
          </p>
          {!canUseEmailOtp && (
            <p className="pc-security-provider-note">
              This account uses an external sign-in provider. Configure two-factor authentication with that provider.
            </p>
          )}
          {!challengeId && (
            <button
              className={`pc-button ${status?.twoFactorEnabled ? "" : "pc-button-primary"}`}
              onClick={() => void startVerification()}
              disabled={loading || requestingCode || !status || !canUseEmailOtp}
            >
              {requestingCode ? <FiRefreshCw className="pc-spin" /> : status?.twoFactorEnabled ? <FiUnlock /> : <FiLock />}
              {requestingCode
                ? "Sending code..."
                : status?.twoFactorEnabled
                  ? "Turn off 2FA"
                  : "Set up 2FA"}
            </button>
          )}

          {challengeId && (
            <form className="pc-security-verify" onSubmit={verifyChange}>
              <p>
                Enter the six-digit code sent to <strong>{challengeEmail}</strong> to{" "}
                {requestedAction === "enable" ? "finish setup" : "confirm turning off 2FA"}.
              </p>
              <div className="pc-security-verify-row">
                <input
                  aria-label="Email verification code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder="000000"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
                <button className="pc-button pc-button-primary" type="submit" disabled={verifyingCode || code.length !== 6}>
                  {verifyingCode ? "Verifying..." : "Confirm"}
                </button>
                <button className="pc-button" type="button" onClick={cancelVerification} disabled={verifyingCode}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          {loadError && <p className="pc-inline-error" role="alert"><FiAlertCircle /> {loadError}</p>}
        </div>
      </section>

      <section className="pc-panel pc-security-activity">
        <div className="pc-panel-head">
          <div>
            <h3>Recent account activity</h3>
            <p>Recent sign-ins and security changes for your account.</p>
          </div>
          <span className="pc-security-count">{status?.events.length || 0} events</span>
        </div>
        {loading ? (
          <div className="pc-security-empty"><FiRefreshCw className="pc-spin" /> Loading activity…</div>
        ) : loadError && !status ? (
          <div className="pc-security-empty"><FiAlertCircle /> Activity could not be loaded.</div>
        ) : status?.events.length ? (
          <div className="pc-security-event-list">
            {status.events.map((item) => {
              const isFailure = item.event.includes("failed");
              const EventIcon = isFailure ? FiAlertCircle : FiCheckCircle;
              return (
                <article className="pc-security-event" key={item._id}>
                  <div className={`pc-security-event-icon ${isFailure ? "is-failure" : ""}`}>
                    <EventIcon />
                  </div>
                  <div className="pc-security-event-main">
                    <h4>{eventLabels[item.event] || item.event.replaceAll("_", " ")}</h4>
                    <p>{item.userAgent || "Unknown device"} · {item.ip || "Unknown IP"}</p>
                  </div>
                  <time dateTime={item.createdAt}>
                    <FiClock /> {new Date(item.createdAt).toLocaleString()}
                  </time>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="pc-security-empty">
            <FiShield />
            <p>No security activity recorded yet.</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default SecurityPage;
