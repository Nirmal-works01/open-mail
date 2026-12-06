import { useState } from 'react';
import {
  LayoutDashboard,
  Settings,
  FileText,
  Send,
  BookOpen,
  Code,
  Activity,
  Shield,
  LogOut,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/provider', label: 'Provider Status', icon: Settings },
  { path: '/templates', label: 'Templates', icon: FileText },
  { path: '/test', label: 'Test Email', icon: Send },
  { path: '/api-docs', label: 'API Docs', icon: BookOpen },
  { path: '/examples', label: 'Integration Examples', icon: Code },
  { path: '/usage', label: 'Usage', icon: Activity },
  { path: '/security', label: 'Security Guide', icon: Shield },
];

type Page = 'overview' | 'provider' | 'templates' | 'test' | 'api-docs' | 'examples' | 'usage' | 'security';

export default function App() {
  const [apiKey, setApiKey] = useState<string>('');
  const [page, setPage] = useState<Page>('overview');

  const navItem = (p: Page, label: string, Icon: React.ComponentType<any>) => (
    <div
      key={p}
      className={`nav-item ${page === p ? 'active' : ''}`}
      onClick={() => setPage(p)}
    >
      <Icon size={18} />
      {label}
    </div>
  );

  if (!apiKey) {
    return <AuthScreen onLogin={(key) => setApiKey(key)} />;
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">Mail<span className="text-primary">Engine</span></div>
        <div className="nav-actions">
          <button className="btn btn-outline" onClick={() => setApiKey('')}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </nav>

      <div className="sidebar">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => navItem(path as Page, label, Icon))}
      </div>

      <main className="main">
        {page === 'overview' && <Overview />}
        {page === 'provider' && <ProviderStatus />}
        {page === 'templates' && <TemplatesList />}
        {page === 'test' && <TestEmail apiKey={apiKey} />}
        {page === 'api-docs' && <APIDocs />}
        {page === 'examples' && <IntegrationExamples />}
        {page === 'usage' && <Usage />}
        {page === 'security' && <SecurityGuide />}
      </main>
    </div>
  );
}

function AuthScreen({ onLogin }: { onLogin: (key: string) => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand">Mail<span className="text-primary">Engine</span></div>
        <h1>Unlock Dashboard</h1>
        <p>Enter your API key to access the dashboard</p>
        <input
          type="password"
          placeholder="API Key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          className="input"
        />
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary" onClick={() => {
          if (!key) { setError('API key is required'); return; }
          onLogin(key);
        }}>
          Unlock Dashboard
        </button>
      </div>
    </div>
  );
}

function Overview() {
  return (
    <div className="page">
      <h1>Overview</h1>
      <p className="muted">Welcome to Mail Engine. Your SMTP. Your Emails. One Simple Engine.</p>
      <div className="cards">
        <Card title="Provider" value="Not configured" />
        <Card title="Sender Address" value="Not configured" />
        <Card title="Templates" value="10" />
        <Card title="API Version" value="v1" />
      </div>
    </div>
  );
}

function ProviderStatus() {
  return (
    <div className="page">
      <h1>Provider Configuration Status</h1>
      <p className="muted">View the status of your configured email delivery provider.</p>
      <div className="card">
        <p><strong>Provider:</strong> {process.env.MAIL_PROVIDER || 'Not set'}</p>
        <p><strong>From Address:</strong> {process.env.MAIL_FROM || 'Not set'}</p>
        <p><strong>Reply-To:</strong> {process.env.MAIL_REPLY_TO || 'Not set'}</p>
        <p className="muted">Credentials are stored server-side only and are never exposed to the dashboard.</p>
      </div>
    </div>
  );
}

function TemplatesList() {
  const templates = [
    'otp',
    'welcome',
    'password-reset',
    'email-verification',
    'contact-thank-you',
    'contact-admin-notification',
    'order-confirmation',
    'account-created',
    'account-activity',
    'generic-notification',
  ];
  return (
    <div className="page">
      <h1>Email Templates</h1>
      <p className="muted">Pre-built responsive HTML email templates for transactional emails.</p>
      <ul className="template-list">
        {templates.map((t) => (
          <li key={t} className="template-item">{t}</li>
        ))}
      </ul>
    </div>
  );
}

function TestEmail({ apiKey }: { apiKey: string }) {
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <div className="page">
      <h1>Test Email</h1>
      <p className="muted">Send a test email to verify your provider configuration.</p>
      <div className="card">
        <input
          type="email"
          placeholder="Recipient email"
          className="input"
          defaultValue="test@example.com"
        />
        <button className="btn btn-primary" disabled={loading} onClick={async () => {
          setLoading(true);
          try {
            const resp = await fetch('/api/v1/emails/test', {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({ to: 'test@example.com', template: 'welcome' }),
            });
            const data = await resp.json();
            setResult(JSON.stringify(data, null, 2));
          } catch (e) {
            setResult('Error: ' + (e as Error).message);
          } finally {
            setLoading(false);
          }
        }}>
          {loading ? 'Sending...' : 'Send Test Email'}
        </button>
        {result && <pre className="result">{result}</pre>}
      </div>
    </div>
  );
}

function APIDocs() {
  return (
    <div className="page">
      <h1>API Documentation</h1>
      <p className="muted">REST API endpoints for sending transactional emails.</p>
      <div className="card">
        <h3>POST /api/v1/emails/send</h3>
        <pre className="code">{JSON.stringify({
          template: 'welcome',
          to: 'customer@example.com',
          variables: { name: 'John', company_name: 'Acme Inc' }
        }, null, 2)}</pre>
        <h3>GET /api/v1/templates</h3>
        <p>List available templates.</p>
      </div>
    </div>
  );
}

function IntegrationExamples() {
  return (
    <div className="page">
      <h1>Integration Examples</h1>
      <p className="muted">Code examples for Node.js, React, Java, PHP, and HTML forms.</p>
      <div className="card">
        <h3>Node.js SDK</h3>
        <pre className="code">npm install @mail-engine/node-sdk</pre>
      </div>
    </div>
  );
}

function Usage() {
  return (
    <div className="page">
      <h1>Usage and Sending Status</h1>
      <p className="muted">Provider logs are the authoritative source of delivery records.</p>
      <div className="card">
        <p className="muted">Persistent usage analytics coming in v2.</p>
      </div>
    </div>
  );
}

function SecurityGuide() {
  return (
    <div className="page">
      <h1>Security Guide</h1>
      <p className="muted">Best practices for securing your Mail Engine deployment.</p>
      <div className="card">
        <ul>
          <li>Never expose MAIL_ENGINE_API_KEY in frontend code.</li>
          <li>Use environment variables for all secrets.</li>
          <li>Verify your sender domain with SPF/DKIM/DMARC.</li>
          <li>Use Reply-To for contact forms, never arbitrary From addresses.</li>
        </ul>
      </div>
    </div>
  );
}

function Card({ children, title, value }: { children?: React.ReactNode; title?: string; value?: string }) {
  return (
    <div className="card">
      {title && <h3>{title}</h3>}
      {value && <div className="card-value">{value}</div>}
      {children}
    </div>
  );
}
