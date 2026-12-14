// src/pages/AfmjInvoicePage.tsx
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
import { Loader, useToast } from "../shared";

const AFMJ_INVOICE = {
  reference: "AFMJ",
  client: "AFMJ",
  items: [
    { description: "Domain Fee", amount: 24000 },
    { description: "Transfer Fee", amount: 2700 },
  ],
  vatRate: 7.5,
  subTotal: 26700,
  vat: 2002.5,
  total: 28702.5,
};

const formatNGN = (n: number) =>
  `₦${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AfmjInvoicePage() {
  const { addToast } = useToast();
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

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
    setPaying(true);
    try {
      await new Promise((r) => setTimeout(r, 1500));
      const reference = `${AFMJ_INVOICE.reference}-${Date.now()
        .toString(36)
        .toUpperCase()}`;
      setSuccess(reference);
      addToast("success", `Payment successful – ${reference}`);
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
            Thank you! Your payment of {formatNGN(AFMJ_INVOICE.total)} was
            received.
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
              Invoice for {AFMJ_INVOICE.client} – Secure Payment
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
              <h2 className="font-semibold">
                Invoice #{AFMJ_INVOICE.reference}
              </h2>
              <p className="text-gray-500 text-sm">
                Domain Registration & Transfer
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
                  {formatNGN(AFMJ_INVOICE.total)}
                </p>
                <p className="text-gray-500 text-xs">Total Due (incl. VAT)</p>
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            {/* Line Items */}
            <h3 className="text-gray-400 text-xs uppercase tracking-wider mb-3">
              Order Items
            </h3>
            <div className="space-y-3 mb-5">
              {AFMJ_INVOICE.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-4 bg-gray-800/40 rounded-lg px-4 py-3 border border-gray-800"
                >
                  <div className="flex items-start gap-2 flex-1">
                    <FiCheckCircle className="text-green-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-200 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-gray-200 flex-shrink-0">
                    {formatNGN(item.amount)}
                  </span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="border-t border-gray-800 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-gray-400">
                <span>Sub Total</span>
                <span className="text-gray-300">
                  {formatNGN(AFMJ_INVOICE.subTotal)}
                </span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>{AFMJ_INVOICE.vatRate}% VAT</span>
                <span className="text-gray-300">
                  {formatNGN(AFMJ_INVOICE.vat)}
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-800 pt-3 mt-2">
                <span className="font-semibold text-white">Total</span>
                <span className="font-bold text-lg text-blue-400">
                  {formatNGN(AFMJ_INVOICE.total)}
                </span>
              </div>
            </div>

            {/* Pay Button */}
            <button
              onClick={handlePay}
              disabled={paying}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-3.5 rounded-lg font-medium flex items-center justify-center gap-2 transition shadow-lg shadow-blue-600/20"
            >
              {paying ? (
                <>
                  <Loader size="w-5 h-5 text-white" /> Processing…
                </>
              ) : (
                <>
                  <FiCreditCard /> Pay {formatNGN(AFMJ_INVOICE.total)}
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
