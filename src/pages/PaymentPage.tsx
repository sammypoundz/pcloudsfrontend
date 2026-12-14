// src/pages/PaymentPage.tsx
import { useState, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiCloud,
  FiCheckCircle,
  FiCreditCard,
  FiAlertCircle,
  FiLock,
  FiChevronLeft,
  FiShield,
  FiRefreshCw,
  FiPrinter,
} from "react-icons/fi";
import { Loader, useToast } from "../shared";

// ---------- PROCESSING STEPS (each takes 15 minutes) ----------
const STEP_DURATION = 15 * 60 * 1000; // 15 minutes per step
const PROCESSING_STEPS = [
  {
    label: "Stationing",
    description: "Stationing your hosting plan. Please wait, processing.",
    icon: FiCloud,
  },
  {
    label: "Debiting",
    description: "Debiting your linked card. Please wait, processing.",
    icon: FiCreditCard,
  },
  {
    label: "Activating",
    description: "Activating your hosting plan. Please wait, processing.",
    icon: FiRefreshCw,
  },
];

// ---------- INVOICE DATA (triggered by ?kspvib) ----------
const INVOICE = {
  items: [
    {
      description:
        "Web Hosting Plan - 1 Month/s (28/10/2026 - 27/11/2026)",
      quantity: "1",
      amount: 16160.88,
    },
  ],
  usdAmount: 12.0,
  fxRate: 1346.74,
  subTotal: 16160.88,
  vatRate: 7.5,
  vat: 1212.07,
  credit: 0.0,
  total: 17372.95,
  dueDate: "28th of October",
  domain: "kiirs.org.ng",
  reference: "KSPVIB",
};

const formatUSD = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatNGN = (n: number) =>
  `N${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatRemaining = (ms: number) => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
};

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [stepStart, setStepStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timersRef = useRef<number[]>([]);

  const kspvib = searchParams.has("kspvib");

  // Advance steps every 15 minutes + tick the elapsed counter each second
  useEffect(() => {
    if (!processing || stepStart === null) return;
    const tick = window.setInterval(() => {
      setElapsed(Date.now() - stepStart);
    }, 1000);
    timersRef.current.push(tick);
    const advance = window.setTimeout(() => {
      if (stepIdx < PROCESSING_STEPS.length - 1) {
        setStepIdx((i) => i + 1);
        setStepStart(Date.now());
        setElapsed(0);
      } else {
        // All steps done
        setProcessing(false);
        setStepStart(null);
      }
    }, STEP_DURATION);
    timersRef.current.push(advance);
    return () => {
      timersRef.current.forEach((t) => {
        window.clearInterval(t);
        window.clearTimeout(t);
      });
      timersRef.current = [];
    };
  }, [processing, stepIdx, stepStart]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => {
        window.clearInterval(t);
        window.clearTimeout(t);
      });
    };
  }, []);

  if (!kspvib) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center px-6 pt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-900 border border-gray-800 rounded-2xl p-8 max-w-md text-center shadow-2xl"
        >
          <FiAlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Invalid payment link</h2>
          <p className="text-gray-400 text-sm mb-6">
            This payment page requires a valid access token in the URL.
          </p>
          <Link
            to="/"
            className="text-blue-400 hover:text-blue-300 text-sm flex items-center justify-center gap-1"
          >
            <FiChevronLeft className="w-4 h-4" /> Back to home
          </Link>
        </motion.div>
      </div>
    );
  }

  const handlePrint = () => {
    document.body.classList.add("printing-invoice");
    const cleanup = () => {
      document.body.classList.remove("printing-invoice");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  };

  const handlePay = async () => {
    setError(null);
    setPaying(true);
    try {
      // Simulated payment – do NOT open Paystack checkout
      await new Promise((r) => setTimeout(r, 1500));
      const reference = `${INVOICE.reference}-${Date.now().toString(36).toUpperCase()}`;
      setPaying(false);
      setSuccess(reference);
      setProcessing(true);
      setStepIdx(0);
      setStepStart(Date.now());
      setElapsed(0);
      addToast("success", `Payment successful – ${reference}`);
    } catch (err) {
      setPaying(false);
      setError(err instanceof Error ? err.message : "Payment failed");
      addToast("error", "Payment failed");
    }
  };

  // ---------- 3-STEP PROCESSING MODAL ----------
  if (processing) {
    const progress = Math.min(100, (elapsed / STEP_DURATION) * 100);
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center px-6 pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gray-900 border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <FiCloud className="text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-white">Processing your order</h2>
              <p className="text-gray-500 text-xs">pKlusters – Order #{INVOICE.reference}</p>
            </div>
            <Loader size="w-5 h-5 text-blue-400 ml-auto" />
          </div>

          {/* Steps */}
          <div className="space-y-4 mb-6">
            {PROCESSING_STEPS.map((s, i) => {
              const StepIcon = s.icon;
              const isCurrent = i === stepIdx;
              const isDone = i < stepIdx;
              return (
                <div
                  key={s.label}
                  className={`flex items-start gap-3 rounded-lg px-4 py-3 border transition ${
                    isCurrent
                      ? "bg-blue-600/10 border-blue-800/50"
                      : isDone
                      ? "bg-green-600/10 border-green-800/50"
                      : "bg-gray-800/40 border-gray-800"
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {isCurrent ? (
                      <Loader size="w-5 h-5 text-blue-400" />
                    ) : isDone ? (
                      <FiCheckCircle className="text-green-500" />
                    ) : (
                      <StepIcon className="text-gray-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-medium ${
                          isCurrent
                            ? "text-blue-300"
                            : isDone
                            ? "text-green-300"
                            : "text-gray-400"
                        }`}
                      >
                        Step {i + 1} – {s.label}
                      </p>
                      {isCurrent && (
                        <span className="text-xs text-blue-400 font-mono flex-shrink-0">
                          {formatRemaining(STEP_DURATION - elapsed)} remaining
                        </span>
                      )}
                      {isDone && (
                        <span className="text-[10px] uppercase tracking-wide text-green-400 flex-shrink-0">
                          Done
                        </span>
                      )}
                    </div>
                    {isCurrent ? (
                      <>
                        <p className="text-xs text-gray-400 mt-1">{s.description}</p>
                        <div className="mt-2 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                          <motion.div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ ease: "linear", duration: 0.5 }}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-gray-500 mt-1">
                        {isDone
                          ? "Completed successfully."
                          : "Waiting for the previous step to finish."}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Please wait message */}
          <div className="flex items-start gap-2 bg-blue-600/10 border border-blue-800/50 rounded-lg px-4 py-3 text-xs text-blue-300">
            <FiShield className="mt-0.5 flex-shrink-0" />
            <span>
              <strong>Pls wait, processing.</strong> Each step takes about 15
              minutes. Please keep this page open until your hosting plan is
              fully provisioned and activated. Your card will be debited only
              after everything is fully stationed.
            </span>
          </div>

          <p className="text-center text-gray-600 text-xs mt-4">
            Reference: {success} · Total {formatNGN(INVOICE.total)}
          </p>
        </motion.div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center px-6 pt-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gray-900 border border-green-800/50 rounded-2xl p-8 max-w-md text-center shadow-2xl"
        >
          <FiCheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Payment successful</h2>
          <p className="text-gray-400 text-sm mb-2">
            Thank you! Your payment of {formatNGN(INVOICE.total)} was received.
          </p>
          <p className="font-mono text-xs text-gray-500 mb-6">
            Reference: {success}          
          </p>
          <Link
            to="/dashboard"
            className="w-full block bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-lg font-medium transition text-center"
          >
            Go to Dashboard
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 pt-24 pb-16 px-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <FiCloud className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">PKLUSTERs</h1>
            <p className="text-gray-500 text-xs">pKlusters – Secure Payment</p>
          </div>
          <FiLock
            className="ml-auto text-green-500"
            title="Secured by Paystack"
          />
        </motion.div>

        {/* Invoice Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl print-invoice-root print:shadow-none"
        >
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 px-6 py-4 border-b border-gray-800 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">Invoice #{INVOICE.reference}</h2>
              <p className="text-gray-500 text-sm">Hosting – 1 Year · {formatUSD(INVOICE.usdAmount)} ≈ {formatNGN(INVOICE.total)}</p>
              <p className="text-gray-500 text-xs">Due on the 28th of November</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handlePrint}
                title="Print / save invoice as PDF"
                aria-label="Print invoice as PDF"
                className="p-2 rounded-lg bg-gray-800/60 border border-gray-700 text-gray-300 hover:text-white hover:bg-gray-700 transition print:hidden"
              >
                <FiPrinter className="w-5 h-5" />
              </button>
              <div className="text-right">
              <p className="text-2xl font-bold text-white">
                {formatNGN(INVOICE.total)}
              </p>
              <p className="text-gray-500 text-xs">Total Due ({formatUSD(INVOICE.usdAmount)} + VAT)</p>
            </div>
            </div>
          </div>

          <div className="px-6 py-5">
            {/* Line Items */}
            <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-3">
              Order Items
            </h3>
            <div className="space-y-3 mb-5">
              {INVOICE.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 bg-gray-800/40 rounded-lg px-4 py-3 border border-gray-800"
                >
                  <div className="flex items-start gap-2 flex-1">
                    <FiCheckCircle className="text-green-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-gray-200 leading-relaxed">
                        {item.description}
                      </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                        {formatUSD(INVOICE.usdAmount)} × {INVOICE.fxRate.toLocaleString()} = {formatNGN(item.amount)}
                    </p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-gray-200 flex-shrink-0">
                    {formatNGN(item.amount)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-gray-800 pt-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 bg-blue-600/10 border-blue-800/50 rounded-lg px-4 py-3 text-xs text-blue-300 mb-2">
                <FiAlertCircle className="flex-shrink-0" />
                <span>
                  This invoice is <strong>due on the 28th of November</strong>.
                </span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Sub Total ({formatUSD(INVOICE.usdAmount)})</span>
                <span className="text-gray-300">
                  {formatNGN(INVOICE.subTotal)}
                </span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{INVOICE.vatRate}% VAT</span>
                <span className="text-gray-300">{formatNGN(INVOICE.vat)}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Credit</span>
                <span className="text-gray-300">
                  {formatNGN(INVOICE.credit)}
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-3 mt-2">
                <span className="font-semibold text-white">Total</span>
                <span className="font-bold text-lg text-blue-400">
                  {formatNGN(INVOICE.total)}
                </span>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mt-4 flex items-center gap-2 bg-red-600/10 border border-red-800/50 rounded-lg px-4 py-3 text-sm text-red-400">
                <FiAlertCircle /> {error}
              </div>
            )}

            {/* Pay Button */}
            <button
              onClick={handlePay}
              disabled={paying}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3.5 rounded-lg font-medium flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20"
            >
              {paying ? (
                <>
                  <Loader size="w-5 h-5 text-white" /> Opening checkout…
                </>
              ) : (
                <>
                  <FiCreditCard /> Pay {formatNGN(INVOICE.total)} with linked card
                </>
              )}
            </button>

            {/* Card linked notice */}
            <div className="mt-4 flex items-start gap-2 bg-green-600/10 border border-green-800/50 rounded-lg px-4 py-3 text-xs text-green-300">
              <FiCheckCircle className="mt-0.5 flex-shrink-0" />
              <span>
                A card is already linked to your account. Your card will be
                debited after your hosting plan is fully stationed
                (provisioned and activated).
              </span>
            </div>

            <p className="text-center text-gray-600 text-xs mt-4">
              Payments are securely processed by Paystack. By clicking pay you
              agree to our terms.
            </p>
          </div>
        </motion.div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-gray-500 hover:text-gray-300 text-sm flex items-center justify-center gap-1 transition"
          >
            <FiChevronLeft className="w-4 h-4" /> Cancel payment
          </Link>
        </div>
      </div>
    </div>
  );
}
