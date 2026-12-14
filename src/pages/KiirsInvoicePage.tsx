// src/pages/KiirsInvoicePage.tsx
// Invoice for KIIRS admin (kiirs.org.ng) – triggered by ?kiirs URL param.
// Domain (annual) and SSL (annual) are priced in NGN with live USD equivalents;
// hosting is priced in USD (monthly) with a live NGN equivalent.
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FiCloud,
  FiCheckCircle,
  FiCreditCard,
  FiLock,
  FiChevronLeft,
  FiPrinter,
} from "react-icons/fi";
import { Loader, useToast, useExchangeRate, initializePaystack } from "../shared";

// Base price list in each service's billing currency
const PRICES = {
  domainNGN: 24000, // Domain Fee – kiirs.org.ng (annual)
  hostingUSD: 12, // Web Hosting Starter (monthly) – $12/month
  sslNGN: 54000, // SSL Certificate (annual)
};

const DUE_LABEL = "23rd of December";

const VAT_RATE = 7.5;

const formatNGN = (n: number) =>
  `₦${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatUSD = (n: number) =>
  `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function KiirsInvoicePage() {
  const { addToast } = useToast();
  const { rate, loading, error } = useExchangeRate();
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  // Converted amounts (null when the live rate isn't available yet)
  const domainUSD = rate ? PRICES.domainNGN / rate : null;
  const hostingNGN = rate ? PRICES.hostingUSD * rate : null;
  const sslUSD = rate ? PRICES.sslNGN / rate : null;

  const subTotalNGN = rate
    ? PRICES.domainNGN + hostingNGN! + PRICES.sslNGN
    : null;
  const vatNGN = subTotalNGN !== null ? (subTotalNGN * VAT_RATE) / 100 : null;
  const totalNGN = subTotalNGN !== null ? subTotalNGN + vatNGN! : null;
  const totalUSD = rate ? totalNGN! / rate : null;

  const items: {
    description: string;
    period: string;
    base: string;
    equiv: string | null;
  }[] = [
    {
      description: "Domain Fee – WebHosting Starter (kiirs.org.ng)",
      period: "Annual",
      base: formatNGN(PRICES.domainNGN),
      equiv: domainUSD !== null ? `${formatUSD(domainUSD)}` : null,
    },
    {
      description: "Web Hosting Starter – kiirs.org.ng",
      period: "Monthly",
      base: formatUSD(PRICES.hostingUSD),
      equiv: hostingNGN !== null ? `${formatNGN(hostingNGN)}` : null,
    },
    {
      description: "SSL Certificate – kiirs.org.ng",
      period: "Annual",
      base: formatNGN(PRICES.sslNGN),
      equiv: sslUSD !== null ? `${formatUSD(sslUSD)}` : null,
    },
  ];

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
    if (totalNGN === null) return;
    setPaying(true);
    try {
      // Real Paystack checkout – charged in Naira (NGN)
      await initializePaystack({
        email: "admin@kiirs.org.ng",
        amount: Math.round(totalNGN * 100), // kobo
        currency: "NGN",
        metadata: {
          invoice: "KIIRS",
          domain: "kiirs.org.ng",
        },
        onSuccess: (reference) => {
          setSuccess(reference);
          addToast("success", `Payment successful – ${reference}`);
        },
        onCancel: () => {
          addToast("info", "Payment cancelled");
        },
      });
    } catch (err) {
      addToast(
        "error",
        err instanceof Error && err.message
          ? err.message
          : "Could not open Paystack checkout",
      );
    } finally {
      setPaying(false);
    }
  };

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
            Thank you! Your payment of {formatNGN(totalNGN ?? 0)} was received.
          </p>
          <p className="font-mono text-xs text-gray-500 mb-6">
            Reference: {success}
          </p>
          <Link
            to="/"
            className="w-full block bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-lg font-medium transition text-center"
          >
            Back to Home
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
            <p className="text-gray-500 text-xs">
              Invoice for KIIRS Admin – Secure Payment
            </p>
          </div>
          <FiLock className="ml-auto text-green-500" title="Secured payment" />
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
              <h2 className="font-semibold">Invoice #KIIRS</h2>
              <p className="text-gray-500 text-sm">
                Domain · Hosting · SSL – kiirs.org.ng
              </p>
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
                  {totalNGN !== null ? formatNGN(totalNGN) : "₦…"}
                </p>
                {totalUSD !== null && (
                  <p className="text-gray-500 text-xs">
                    ≈ {formatUSD(totalUSD)} (incl. VAT)
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            {/* Line Items */}
            <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-3">
              Order Items
            </h3>
            <div className="space-y-3 mb-5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-gray-800/40 rounded-lg px-4 py-3 border border-gray-800"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-2 flex-1">
                      <FiCheckCircle className="text-green-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-gray-200 leading-relaxed">
                          {item.description}
                        </p>
                        <p className="text-xs text-gray-500">{item.period}</p>
                      </div>
                    </div>
                    <span className="text-sm font-medium text-gray-200 flex-shrink-0 text-right">
                      {item.base}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 text-right mt-1">
                    {item.equiv
                      ? `≈ ${item.equiv}`
                      : loading
                        ? "Converting currency…"
                        : error
                          ? "USD equivalent unavailable"
                          : ""}
                  </p>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-gray-800 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Sub Total</span>
                <span className="text-gray-300">
                  {subTotalNGN !== null ? formatNGN(subTotalNGN) : "₦…"}
                </span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{VAT_RATE}% VAT</span>
                <span className="text-gray-300">
                  {vatNGN !== null ? formatNGN(vatNGN) : "₦…"}
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-3 mt-2">
                <span className="font-semibold text-white">Total</span>
                <span className="text-right">
                  <span className="block font-bold text-lg text-blue-400">
                    {totalNGN !== null ? formatNGN(totalNGN) : "₦…"}
                  </span>
                  {totalUSD !== null && (
                    <span className="block text-xs text-gray-500">
                      ≈ {formatUSD(totalUSD)}
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Billing note */}
            <p className="text-xs text-gray-500 mt-4">
              Note: this invoice is due on the {DUE_LABEL}. The domain and SSL
              fees are billed annually; the hosting plan is billed monthly at
              $12/month (charged in Naira at the prevailing rate).
            </p>

            {/* Due date banner */}
            <div className="mt-4 flex items-center gap-2 bg-yellow-600/10 border border-yellow-800/50 rounded-lg px-4 py-3 text-xs text-yellow-300">
              <FiLock className="flex-shrink-0" />
              <span>
                Payment is due on the <strong>{DUE_LABEL}</strong>. Next
                month's hosting will be invoiced automatically after payment.
              </span>
            </div>

            {/* Pay Button */}
            <button
              onClick={handlePay}
              disabled={paying || totalNGN === null}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3.5 rounded-lg font-medium flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20"
            >
              {paying ? (
                <>
                  <Loader size="w-5 h-5 text-white" /> Processing…
                </>
              ) : (
                <>
                  <FiCreditCard /> Pay{" "}
                  {totalNGN !== null ? formatNGN(totalNGN) : ""} in Naira
                </>
              )}
            </button>

            <p className="text-center text-gray-600 text-xs mt-4">
              By clicking pay you agree to our terms.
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
