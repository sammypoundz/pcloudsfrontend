import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCheck,
  FiLock,
  FiMail,
  FiMapPin,
  FiUser,
  FiFileText,
  FiSettings,
} from "react-icons/fi";
import {
  useAuth,
  useToast,
  Loader,
  updateUserProfile,
  changePassword,
  emptyAddress,
  emptyTaxInformation,
  emptyInvoicePreferences,
} from "../shared";
import type { Address, TaxInformation, InvoicePreferences } from "../shared";
import "../styles/customer-dashboard.css";

const NOT_PROVIDED = "Not provided";

const show = (value: string | undefined | null) =>
  value !== undefined && value !== null && String(value).trim() !== ""
    ? String(value).trim()
    : NOT_PROVIDED;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type EditCard = "none" | "identity" | "billing" | "residential" | "tax" | "invoice";

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [billing, setBilling] = useState<Address>(user?.billingAddress || emptyAddress);
  const [residential, setResidential] = useState<Address>(
    user?.residentialAddress || emptyAddress
  );
  const [taxInfo, setTaxInfo] = useState<TaxInformation>(
    user?.taxInformation || emptyTaxInformation
  );
  const [invoicePrefs, setInvoicePrefs] = useState<InvoicePreferences>(
    user?.invoicePreferences || emptyInvoicePreferences
  );
  const currency = user?.currency || "NGN";

  const [editing, setEditing] = useState<EditCard>("none");
  const [origIdentity, setOrigIdentity] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [origBilling, setOrigBilling] = useState<Address | null>(null);
  const [origResidential, setOrigResidential] = useState<Address | null>(null);
  const [origTax, setOrigTax] = useState<TaxInformation | null>(null);
  const [origInvoice, setOrigInvoice] = useState<InvoicePreferences | null>(null);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [cardError, setCardError] = useState<{ card: EditCard; message: string } | null>(
    null
  );

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const isSaving = (card: EditCard) => Boolean(saving[card]);

  const clearError = () => setCardError(null);

  const enterEdit = (card: Extract<EditCard, Exclude<EditCard, "none">>) => {
    clearError();
    if (card === "identity") setOrigIdentity({ name, email });
    else if (card === "billing") setOrigBilling(billing);
    else if (card === "residential") setOrigResidential(residential);
    else if (card === "tax") setOrigTax(taxInfo);
    else if (card === "invoice") setOrigInvoice(invoicePrefs);
    setEditing(card);
  };

  const cancelEdit = (card: Extract<EditCard, Exclude<EditCard, "none">>) => {
    if (card === "identity" && origIdentity) {
      setName(origIdentity.name);
      setEmail(origIdentity.email);
    } else if (card === "billing" && origBilling) setBilling(origBilling);
    else if (card === "residential" && origResidential)
      setResidential(origResidential);
    else if (card === "tax" && origTax) setTaxInfo(origTax);
    else if (card === "invoice" && origInvoice) setInvoicePrefs(origInvoice);
    setEditing("none");
  };

  const handleSaveIdentity = async () => {
    clearError();
    if (!name.trim()) {
      setCardError({ card: "identity", message: "Full name is required" });
      return;
    }
    if (!email.trim() || !EMAIL_RE.test(email)) {
      setCardError({ card: "identity", message: "A valid email address is required" });
      return;
    }
    setSaving((prev) => ({ ...prev, identity: true }));
    try {
      const updatedUser = await updateUserProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });
      setUser(updatedUser);
      localStorage.setItem("auth_user", JSON.stringify(updatedUser));
      setEditing("none");
      addToast("success", "Account identity updated");
    } catch (error) {
      addToast(
        "error",
        error instanceof Error ? error.message : "Failed to update account identity"
      );
    } finally {
      setSaving((prev) => { const { identity: _, ...rest } = prev; return rest; });
    }
  };

  const handleSaveCard = async (card: Extract<EditCard, Exclude<EditCard, "none" | "identity">>) => {
    clearError();
    setSaving((prev) => ({ ...prev, [card]: true }));
    try {
      const payload: Record<string, unknown> = {};
      if (card === "billing") payload.billingAddress = billing;
      else if (card === "residential") payload.residentialAddress = residential;
      else if (card === "tax") payload.taxInformation = taxInfo;
      else if (card === "invoice") payload.invoicePreferences = invoicePrefs;

      const updatedUser = await updateUserProfile(payload);
      setUser(updatedUser);
      localStorage.setItem("auth_user", JSON.stringify(updatedUser));
      setEditing("none");
      addToast("success", `${card.charAt(0).toUpperCase() + card.slice(1)} updated`);
    } catch (error) {
      addToast(
        "error",
        error instanceof Error ? error.message : `Failed to update ${card}`
      );
    } finally {
      setSaving((prev) => { const { [card]: _, ...rest } = prev; return rest; });
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      addToast("error", "New passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      addToast("error", "Password must be at least 8 characters");
      return;
    }
    setPasswordLoading(true);
    try {
      await changePassword(oldPassword, newPassword);
      addToast("success", "Your password has been changed");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      addToast("error", error instanceof Error ? error.message : "Password change failed");
    } finally {
      setPasswordLoading(false);
    }
  };

  const initials = (user?.name || user?.email || "P")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  // Read-only row
  const readonlyRow = (label: string, value: string) => (
    <div className="pc-field-row" key={label}>
      <span className="pc-field-label">{label}</span>
      <span className="pc-field-value">{show(value)}</span>
    </div>
  );

  // Input row
  const inputRow = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    props?: { type?: string; required?: boolean; placeholder?: string }
  ) => (
    <label className="pc-input-label" key={label}>
      <span>{label}</span>
      <input
        type={props?.type ?? "text"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        {...(props?.required ? { required: true } : {})}
        {...(props?.placeholder ? { placeholder: props.placeholder } : {})}
      />
    </label>
  );

  const cardActions = (
    card: EditCard,
    onCancel: () => void,
    onSave: () => void,
    saveLabel = "Save changes"
  ) => (
    <div className="pc-card-actions">
      <button type="button" className="pc-button" onClick={onCancel} disabled={isSaving(card)}>
        Cancel
      </button>
      <button
        type="button"
        className="pc-button pc-button-primary"
        onClick={onSave}
        disabled={isSaving(card)}
      >
        {isSaving(card) ? <Loader size="w-4 h-4" color="text-current" /> : saveLabel}
      </button>
    </div>
  );

  return (
    <div className="pc-page pc-profile-page">
      <header className="pc-welcome">
        <div>
          <p className="pc-eyebrow">Account</p>
          <h2>Profile</h2>
          <p>Manage your personal information and sign-in details.</p>
        </div>
      </header>

      <section className="pc-panel pc-profile-hero">
        <div className="pc-profile-avatar">{initials || "P"}</div>
        <div className="pc-profile-identity">
          <h3>{user?.name || "Your profile"}</h3>
          <p><FiMail /> {user?.email}</p>
          <div className="pc-profile-badges">
            <span>
              <FiCheck />
              {user?.provider === "github" ? "GitHub account" : "Email account"}
            </span>
            {user?.accountType && <span>{user.accountType} account</span>}
          </div>
        </div>
        <Link className="pc-button" to="/dashboard/security">
          Security <FiArrowUpRight />
        </Link>
      </section>

      <div className="pc-profile-grid">
        {/* Billing identity */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Billing identity</h3>
              <p>Name and email used for invoices and account records.</p>
            </div>
            <FiUser />
          </div>
          {editing === "identity" ? (
            <form className="pc-card-body pc-card-edit" onSubmit={(event) => event.preventDefault()}>
              {cardError?.card === "identity" && (
                <p className="pc-inline-error">{cardError.message}</p>
              )}
              {inputRow("Full name", name, setName, { required: true })}
              {inputRow("Email address", email, setEmail, {
                type: "email",
                required: true,
              })}
              {cardActions("identity", () => cancelEdit("identity"), handleSaveIdentity)}
            </form>
          ) : (
            <div className="pc-card-body pc-card-readonly">
              {readonlyRow("Full name", name)}
              {readonlyRow("Email address", email)}
              <div className="pc-card-actions-view">
                <button
                  type="button"
                  className="pc-button pc-button-edit"
                  onClick={() => enterEdit("identity")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Billing address */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Billing address</h3>
              <p>Address used for invoices and tax receipts.</p>
            </div>
            <FiMapPin />
          </div>
          {editing === "billing" ? (
            <form className="pc-card-body pc-card-edit" onSubmit={(event) => event.preventDefault()}>
              {cardError?.card === "billing" && (
                <p className="pc-inline-error">{cardError.message}</p>
              )}
              <div className="pc-address-cols">
                <div className="pc-address-column">
                  {inputRow("Street address", billing.street, (value) =>
                    setBilling({ ...billing, street: value })
                  )}
                  {inputRow("City", billing.city, (value) =>
                    setBilling({ ...billing, city: value })
                  )}
                  {inputRow("State / province", billing.state, (value) =>
                    setBilling({ ...billing, state: value })
                  )}
                </div>
                <div className="pc-address-column">
                  {inputRow("Postal code", billing.postalCode, (value) =>
                    setBilling({ ...billing, postalCode: value })
                  )}
                  {inputRow("Country", billing.country, (value) =>
                    setBilling({ ...billing, country: value })
                  )}
                </div>
              </div>
              {cardActions("billing", () => cancelEdit("billing"), () =>
                handleSaveCard("billing")
              )}
            </form>
          ) : (
            <div className="pc-card-body pc-card-readonly">
              {readonlyRow("Street address", billing.street)}
              {readonlyRow("City", billing.city)}
              {readonlyRow("State / province", billing.state)}
              {readonlyRow("Postal code", billing.postalCode)}
              {readonlyRow("Country", billing.country)}
              <div className="pc-card-actions-view">
                <button
                  type="button"
                  className="pc-button pc-button-edit"
                  onClick={() => enterEdit("billing")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Residential address */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Residential address</h3>
              <p>Your residential address for account records.</p>
            </div>
            <FiMapPin />
          </div>
          {editing === "residential" ? (
            <form className="pc-card-body pc-card-edit" onSubmit={(event) => event.preventDefault()}>
              {cardError?.card === "residential" && (
                <p className="pc-inline-error">{cardError.message}</p>
              )}
              <div className="pc-address-cols">
                <div className="pc-address-column">
                  {inputRow("Street address", residential.street, (value) =>
                    setResidential({ ...residential, street: value })
                  )}
                  {inputRow("City", residential.city, (value) =>
                    setResidential({ ...residential, city: value })
                  )}
                  {inputRow("State / province", residential.state, (value) =>
                    setResidential({ ...residential, state: value })
                  )}
                </div>
                <div className="pc-address-column">
                  {inputRow("Postal code", residential.postalCode, (value) =>
                    setResidential({ ...residential, postalCode: value })
                  )}
                  {inputRow("Country", residential.country, (value) =>
                    setResidential({ ...residential, country: value })
                  )}
                </div>
              </div>
              {cardActions("residential", () => cancelEdit("residential"), () =>
                handleSaveCard("residential")
              )}
            </form>
          ) : (
            <div className="pc-card-body pc-card-readonly">
              {readonlyRow("Street address", residential.street)}
              {readonlyRow("City", residential.city)}
              {readonlyRow("State / province", residential.state)}
              {readonlyRow("Postal code", residential.postalCode)}
              {readonlyRow("Country", residential.country)}
              <div className="pc-card-actions-view">
                <button
                  type="button"
                  className="pc-button pc-button-edit"
                  onClick={() => enterEdit("residential")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Tax information */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Tax information</h3>
              <p>Tax details used on invoices and receipts.</p>
            </div>
            <FiFileText />
          </div>
          {editing === "tax" ? (
            <form className="pc-card-body pc-card-edit" onSubmit={(event) => event.preventDefault()}>
              {cardError?.card === "tax" && (
                <p className="pc-inline-error">{cardError.message}</p>
              )}
              {inputRow("Tax ID / VAT number", taxInfo.taxId, (value) =>
                setTaxInfo({ ...taxInfo, taxId: value })
              )}
              {inputRow("Tax name", taxInfo.taxName, (value) =>
                setTaxInfo({ ...taxInfo, taxName: value })
              )}
              {inputRow("Tax address", taxInfo.taxAddress, (value) =>
                setTaxInfo({ ...taxInfo, taxAddress: value })
              )}
              {cardActions("tax", () => cancelEdit("tax"), () => handleSaveCard("tax"))}
            </form>
          ) : (
            <div className="pc-card-body pc-card-readonly">
              {readonlyRow("Tax ID / VAT number", taxInfo.taxId)}
              {readonlyRow("Tax name", taxInfo.taxName)}
              {readonlyRow("Tax address", taxInfo.taxAddress)}
              <div className="pc-card-actions-view">
                <button
                  type="button"
                  className="pc-button pc-button-edit"
                  onClick={() => enterEdit("tax")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Invoice preferences */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Invoice preferences</h3>
              <p>How you receive your invoices.</p>
            </div>
            <FiSettings />
          </div>
          {editing === "invoice" ? (
            <form className="pc-card-body pc-card-edit" onSubmit={(event) => event.preventDefault()}>
              {cardError?.card === "invoice" && (
                <p className="pc-inline-error">{cardError.message}</p>
              )}
              {inputRow("Invoice email", invoicePrefs.invoiceEmail, (value) =>
                setInvoicePrefs({ ...invoicePrefs, invoiceEmail: value })
              )}
              <label className="pc-toggle-label">
                <input
                  type="checkbox"
                  checked={invoicePrefs.receiveEmailInvoices}
                  onChange={(event) =>
                    setInvoicePrefs({
                      ...invoicePrefs,
                      receiveEmailInvoices: event.target.checked,
                    })
                  }
                />
                Receive invoices by email
              </label>
              {cardActions("invoice", () => cancelEdit("invoice"), () =>
                handleSaveCard("invoice")
              )}
            </form>
          ) : (
            <div className="pc-card-body pc-card-readonly">
              {readonlyRow("Invoice email", invoicePrefs.invoiceEmail)}
              {readonlyRow(
                "Receive invoices by email",
                invoicePrefs.receiveEmailInvoices ? "Yes" : "No"
              )}
              <div className="pc-card-actions-view">
                <button
                  type="button"
                  className="pc-button pc-button-edit"
                  onClick={() => enterEdit("invoice")}
                >
                  Edit
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Account currency */}
        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Account currency</h3>
              <p>Your account billing currency.</p>
            </div>
          </div>
          <div className="pc-card-body pc-card-readonly">
            {readonlyRow("Account currency", currency)}
            <p className="pc-caption">
              Account currency is fixed to <strong>NGN</strong> (Nigerian Naira) and cannot be changed.
            </p>
          </div>
        </section>

        <section className="pc-panel">
          <div className="pc-panel-head">
            <div>
              <h3>Change password</h3>
              <p>Choose a strong password you don’t use elsewhere.</p>
            </div>
            <FiLock />
          </div>
          {user?.provider === "github" ? (
            <div className="pc-profile-notice">
              This account uses GitHub sign-in. Manage its password through GitHub.
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="pc-profile-form">
              <label>
                <span>Current password</span>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(event) => setOldPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                <span>New password</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
              <label>
                <span>Confirm new password</span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
              <div className="pc-profile-form-actions">
                <p>Use at least 8 characters.</p>
                <button className="pc-button pc-button-primary" type="submit" disabled={passwordLoading}>
                  {passwordLoading ? <Loader size="w-4 h-4" color="text-current" /> : "Update password"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};

export default ProfilePage;
