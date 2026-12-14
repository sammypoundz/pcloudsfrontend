// src/pages/SettingsPage.tsx
import { useState } from 'react';
import { useToast } from '../shared';
import '../styles/customer-dashboard.css';

const SettingsPage = () => {
  const [emailNotifications, setEmailNotifications] = useState(() => localStorage.getItem('emailNotifications') === 'true');
  const { addToast } = useToast();

  const saveSettings = () => {
    localStorage.setItem('emailNotifications', emailNotifications.toString());
    addToast('success', 'Settings saved!');
  };

  return (
    <div className="pc-page">
      <section className="pc-welcome">
        <div>
          <p className="pc-eyebrow">Account</p>
          <h2>Settings</h2>
          <p>Manage your display preferences and notifications.</p>
        </div>
      </section>

      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Account currency</h3>
            <p>Your account billing currency.</p>
          </div>
        </div>
        <div style={{ padding: 16 }}>
          <div className="pc-settings-item">
            <span className="pc-settings-label">Currency</span>
            <span className="pc-settings-value">NGN — Nigerian Naira</span>
          </div>
          <p className="pc-caption">
            Your account currency is fixed to <strong>NGN</strong> and cannot be changed. All billing and invoices are charged in Naira.
          </p>
        </div>
      </section>

      <section className="pc-panel">
        <div className="pc-panel-head">
          <div>
            <h3>Email notifications</h3>
            <p>Receive updates about your clusters and billing.</p>
          </div>
        </div>
        <div className="pc-settings-section">
          <span className="pc-settings-label">Email notifications</span>
          <button onClick={() => setEmailNotifications(!emailNotifications)} className={`relative w-12 h-6 rounded-full transition ${emailNotifications ? 'bg-blue-600' : 'bg-gray-700'}`}>
            <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${emailNotifications ? 'transform translate-x-6' : ''}`} />
          </button>
        </div>
      </section>

      <button className="pc-button pc-button-primary" style={{ width: '100%' }} onClick={saveSettings}>
        Save settings
      </button>
    </div>
  );
};

export default SettingsPage;