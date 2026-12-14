import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiCode, FiLogOut } from "react-icons/fi";
import { useAuth } from "../shared";

export default function DeveloperDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b12] px-5 py-12 text-white">
      <section className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center shadow-2xl sm:p-12">
        <span className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
          <FiCode className="h-7 w-7" />
        </span>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">
          Developer workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Coming soon
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">
          We’re building the developer dashboard. Your account is set up as a
          developer, and this is where your API and integration tools will live.
        </p>
        <p className="mt-6 text-sm text-slate-500">{user?.email}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <FiArrowLeft />
            Back to PKLUSTERs
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/", { replace: true });
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-slate-950 transition hover:bg-slate-200"
          >
            <FiLogOut />
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}
