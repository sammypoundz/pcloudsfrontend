import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { FiArrowRight, FiCode, FiUser } from "react-icons/fi";
import { useAuth, useToast, type User } from "../shared";

type AccountType = NonNullable<User["accountType"]>;

const destinationFor = (accountType: AccountType) =>
  accountType === "developer" ? "/developer-dashboard" : "/dashboard";

export default function OnboardingPage() {
  const { user, chooseAccountType } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [selecting, setSelecting] = useState<AccountType | null>(null);
  const [error, setError] = useState("");

  if (user?.accountType && user.onboardingComplete !== false) {
    return <Navigate to={destinationFor(user.accountType)} replace />;
  }

  const selectAccountType = async (accountType: AccountType) => {
    setSelecting(accountType);
    setError("");
    try {
      await chooseAccountType(accountType);
      navigate(destinationFor(accountType), { replace: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save your account type";
      setError(message);
      addToast("error", message);
    } finally {
      setSelecting(null);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b12] px-5 py-12 text-white">
      <div className="w-full max-w-4xl">
        <header className="mb-14 flex items-center justify-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white font-bold text-black">
            P
          </span>
          <span className="text-xl font-semibold tracking-tight">PKLUSTERs</span>
        </header>

        <section className="mx-auto max-w-2xl text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
            A quick setup
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            How will you use PKLUSTERs?
          </h1>
          <p className="mt-4 text-sm leading-6 text-slate-400 sm:text-base">
            Choose the workspace that best fits what you need. We’ll tailor your
            experience around it.
          </p>
        </section>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <button
            type="button"
            disabled={selecting !== null}
            onClick={() => selectAccountType("client")}
            className="group rounded-2xl border border-slate-700 bg-slate-900/70 p-6 text-left transition hover:-translate-y-1 hover:border-blue-400 hover:bg-slate-900 disabled:cursor-wait disabled:opacity-60 sm:p-8"
          >
            <span className="mb-7 grid h-12 w-12 place-items-center rounded-xl bg-blue-500/15 text-blue-300">
              <FiUser className="h-6 w-6" />
            </span>
            <span className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-xl font-semibold">Client</span>
                <span className="mt-2 block text-sm leading-6 text-slate-400">
                  Manage domains, hosting, SSL, invoices, and your PKLUSTERs
                  services.
                </span>
              </span>
              {selecting === "client" ? (
                <span className="text-sm text-blue-300">Saving…</span>
              ) : (
                <FiArrowRight className="h-5 w-5 shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-white" />
              )}
            </span>
          </button>

          <button
            type="button"
            disabled={selecting !== null}
            onClick={() => selectAccountType("developer")}
            className="group rounded-2xl border border-slate-700 bg-slate-900/70 p-6 text-left transition hover:-translate-y-1 hover:border-violet-400 hover:bg-slate-900 disabled:cursor-wait disabled:opacity-60 sm:p-8"
          >
            <span className="mb-7 grid h-12 w-12 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
              <FiCode className="h-6 w-6" />
            </span>
            <span className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-xl font-semibold">Developer</span>
                <span className="mt-2 block text-sm leading-6 text-slate-400">
                  Continue to the developer workspace for APIs and integration
                  tools.
                </span>
              </span>
              {selecting === "developer" ? (
                <span className="text-sm text-violet-300">Saving…</span>
              ) : (
                <FiArrowRight className="h-5 w-5 shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-white" />
              )}
            </span>
          </button>
        </div>

        {error && (
          <p className="mt-6 text-center text-sm text-red-300" role="alert">
            {error}
          </p>
        )}

        <p className="mt-8 text-center text-xs text-slate-500">
          Signed in as {user?.email}
        </p>
      </div>
    </main>
  );
}
