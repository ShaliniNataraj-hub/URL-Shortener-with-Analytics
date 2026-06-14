/* eslint-disable react/prop-types */
import React, { useState, useEffect } from 'react';

const API_BASE = '/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login'); // 'login' | 'signup' | 'dashboard' | 'stats' | 'public-stats'
  const [selectedUrlId, setSelectedUrlId] = useState(null);
  const [selectedUrlCode, setSelectedUrlCode] = useState('');
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  // Sync theme to document body
  useEffect(() => {
    document.body.className = theme === 'light' ? 'light-theme' : '';
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Detect Public Stats mode on page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const statsCode = params.get('stats');
    if (statsCode) {
      setSelectedUrlCode(statsCode);
      setView('public-stats');
    }
  }, []);

  // Synchronize authentication status
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data);
          // Only redirect to dashboard if the user is currently on login or signup pages
          if (view === 'login' || view === 'signup') {
            setView('dashboard');
          }
        } else {
          setToken('');
        }
      } catch (_) {
        setToken('');
      }
    };

    if (token) {
      localStorage.setItem('token', token);
      fetchUser();
    } else {
      localStorage.removeItem('token');
      setUser(null);
      if (view !== 'public-stats' && view !== 'signup') {
        setView('login');
      }
    }
  }, [token, view]);

  const handleLogout = () => {
    setToken('');
  };

  return (
    <div>
      <div className="bg-blob blob-purple"></div>
      <div className="bg-blob blob-cyan"></div>
      <Navbar user={user} onViewChange={setView} onLogout={handleLogout} theme={theme} onToggleTheme={toggleTheme} />
      <main className="container">
        {view === 'login' && <Login setToken={setToken} setView={setView} />}
        {view === 'signup' && <Signup setToken={setToken} setView={setView} />}
        {view === 'dashboard' && token && (
          <Dashboard 
            token={token} 
            onViewStats={(id) => {
              setSelectedUrlId(id);
              setView('stats');
            }} 
          />
        )}
        {view === 'stats' && token && (
          <UrlStats 
            token={token} 
            urlId={selectedUrlId} 
            onBack={() => setView('dashboard')} 
          />
        )}
        {view === 'public-stats' && (
          <PublicUrlStats 
            code={selectedUrlCode} 
            onBack={() => {
              // Clear URL search params
              window.history.pushState({}, document.title, window.location.pathname);
              setView(token ? 'dashboard' : 'login');
            }} 
          />
        )}
      </main>
    </div>
  );
}

// ================= NAVBAR =================
function Navbar({ user, onViewChange, onLogout, theme, onToggleTheme }) {
  const isLight = theme === 'light';
  return (
    <nav style={{ 
      borderBottom: '1px solid var(--border-color)', 
      background: isLight ? 'rgba(255, 255, 255, 0.8)' : 'rgba(7, 9, 19, 0.8)', 
      backdropFilter: 'blur(12px)', 
      position: 'sticky', 
      top: 0, 
      zIndex: 100 
    }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1.5rem' }}>
        <h2 style={{ margin: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.65rem' }} onClick={() => user && onViewChange('dashboard')}>
          <span style={{ fontSize: '1.65rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.04em' }}>⚡ ShortURL</span>
        </h2>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <button className="btn btn-secondary" style={{ padding: '0.55rem 0.8rem', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px' }} onClick={onToggleTheme} title="Toggle Light/Dark Theme">
            {isLight ? '🌙' : '☀️'}
          </button>
          
          {user && (
            <>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'none', mdDisplay: 'inline' }}>
                Signed in: <strong style={{ color: 'var(--text-primary)' }}>{user.email}</strong>
              </span>
              <button className="btn btn-secondary" style={{ padding: '0.55rem 1.1rem', borderRadius: '10px' }} onClick={onLogout}>Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

// ================= LOGIN =================
function Login({ setToken, setView }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel glowing-border animate-fade-in" style={{ maxWidth: '440px', margin: '4rem auto', boxShadow: '0 20px 50px rgba(0,0,0,0.3)' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>⚡</span>
        <h2 style={{ marginBottom: '0.25rem' }}>Welcome Back</h2>
        <p style={{ fontSize: '0.9rem' }}>Enter credentials to access your console</p>
      </div>
      
      {error && <div className="alert alert-error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email Address</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">✉️</span>
            <input className="input-control" type="email" placeholder="you@domain.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>
        <div className="form-group">
          <label>Password</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">🔒</span>
            <input className="input-control" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', marginTop: '1.25rem', padding: '0.9rem' }} disabled={loading}>
          {loading ? 'Verifying...' : 'Sign In'}
        </button>
      </form>
      
      <p style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.9rem' }}>
        Don't have an account?{' '}
        <span style={{ color: 'var(--accent-cyan)', cursor: 'pointer', fontWeight: 700, textDecoration: 'underline' }} onClick={() => setView('signup')}>Create one</span>
      </p>
    </div>
  );
}

// ================= SIGN UP =================
function Signup({ setToken, setView }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Account setup failed');
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel glowing-border animate-fade-in" style={{ maxWidth: '440px', margin: '4rem auto', boxShadow: '0 20px 50px rgba(0,0,0,0.3)' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '0.5rem' }}>🚀</span>
        <h2 style={{ marginBottom: '0.25rem' }}>Create Account</h2>
        <p style={{ fontSize: '0.9rem' }}>Get started with premium URL shortening analytics</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email Address</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">✉️</span>
            <input className="input-control" type="email" placeholder="you@domain.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
        </div>
        <div className="form-group">
          <label>Password (Min 6 characters)</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">🔒</span>
            <input className="input-control" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', marginTop: '1.25rem', padding: '0.9rem' }} disabled={loading}>
          {loading ? 'Setting up account...' : 'Create Free Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1.75rem', fontSize: '0.9rem' }}>
        Already have an account?{' '}
        <span style={{ color: 'var(--accent-cyan)', cursor: 'pointer', fontWeight: 700, textDecoration: 'underline' }} onClick={() => setView('login')}>Sign In</span>
      </p>
    </div>
  );
}

// ================= SHORTENER HUB =================
function ShortenerHub({ token, onUrlCreated, onUrlsCreated }) {
  const [activeTab, setActiveTab] = useState('single');

  return (
    <div className="glass-panel glowing-border" style={{ padding: '1.75rem' }}>
      <div className="tabs-header">
        <button 
          className={`tab-btn ${activeTab === 'single' ? 'active' : ''}`} 
          onClick={() => setActiveTab('single')}
        >
          ⚡ Single Link
        </button>
        <button 
          className={`tab-btn ${activeTab === 'bulk' ? 'active' : ''}`} 
          onClick={() => setActiveTab('bulk')}
        >
          📂 Bulk CSV
        </button>
      </div>

      {activeTab === 'single' ? (
        <CreateUrlForm token={token} onUrlCreated={onUrlCreated} />
      ) : (
        <BulkCsvForm token={token} onUrlsCreated={onUrlsCreated} />
      )}
    </div>
  );
}

// ================= CREATE LINK FORM =================
function CreateUrlForm({ token, onUrlCreated }) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/urls`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ originalUrl, customAlias, expiresAt: expiresAt || null })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not shorten link');

      setOriginalUrl('');
      setCustomAlias('');
      setExpiresAt('');
      onUrlCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Create Short Link</h3>
      {error && <div className="alert alert-error" style={{ padding: '0.75rem', fontSize: '0.85rem' }}>{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Destination Long URL</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">🔗</span>
            <input className="input-control" type="url" placeholder="https://example.com/long-url" value={originalUrl} onChange={e => setOriginalUrl(e.target.value)} required />
          </div>
        </div>
        <div className="form-group">
          <label>Custom Alias (Optional)</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">🏷️</span>
            <input className="input-control" type="text" placeholder="e.g. marketing-campaign" value={customAlias} onChange={e => setCustomAlias(e.target.value)} />
          </div>
        </div>
        <div className="form-group">
          <label>Expiration Date (Optional)</label>
          <div className="input-icon-wrapper">
            <span className="input-icon">📅</span>
            <input className="input-control" type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem', padding: '0.8rem' }} disabled={loading}>
          {loading ? 'Creating...' : 'Shorten Link'}
        </button>
      </form>
    </div>
  );
}

// ================= BULK CSV UPLOAD =================
function BulkCsvForm({ token, onUrlsCreated }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [csvPreview, setCsvPreview] = useState([]);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n');
      const parsedUrls = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const cols = line.split(',');
        const urlInput = cols[0] ? cols[0].trim() : '';

        // Skip headers
        if (i === 0 && (urlInput.toLowerCase().includes('url') || urlInput.toLowerCase().includes('original'))) {
          continue;
        }

        if (urlInput) {
          parsedUrls.push({
            originalUrl: urlInput,
            customAlias: cols[1] ? cols[1].trim() : '',
            expiresAt: cols[2] ? cols[2].trim() : ''
          });
        }
      }

      setCsvPreview(parsedUrls);
    };
    reader.onerror = () => {
      setError('Failed to read CSV file.');
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (csvPreview.length === 0) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE}/urls/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ urls: csvPreview })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process import.');

      alert(`Successfully imported ${data.count} shortened URLs!`);
      setCsvPreview([]);
      onUrlsCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <h3 style={{ fontSize: '1.25rem', marginBottom: '1.25rem' }}>Import Bulk Links</h3>
      {error && <div className="alert alert-error" style={{ padding: '0.75rem', fontSize: '0.85rem' }}>{error}</div>}
      
      <div className="form-group">
        <label>Upload CSV File</label>
        <label htmlFor="csv-file-input" className="btn btn-secondary" style={{ width: '100%', borderStyle: 'dashed', borderWidth: '2px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer', borderColor: 'var(--border-color)', borderRadius: '10px', background: 'rgba(0,0,0,0.15)' }}>
          <span style={{ fontSize: '1.5rem' }}>📂</span>
          <span style={{ fontWeight: 700 }}>Choose links.csv</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Click to browse files</span>
        </label>
        <input 
          id="csv-file-input" 
          type="file" 
          accept=".csv" 
          style={{ display: 'none' }} 
          onChange={handleFileUpload} 
        />
        <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.6rem', lineHeight: '1.4' }}>
          Format: <code>originalUrl,customAlias,expiresAt</code> (e.g., <code>https://site.com,myalias,2026-12-31T23:59</code>)
        </p>
      </div>

      {csvPreview.length > 0 && (
        <div style={{ marginTop: '1.25rem' }} className="animate-fade-in">
          <p style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.35rem' }}>Preview ({csvPreview.length} links):</p>
          <div style={{ maxHeight: '110px', overflowY: 'auto', background: 'rgba(0,0,0,0.25)', padding: '0.6rem', borderRadius: '8px', fontSize: '0.75rem', border: '1px solid var(--border-color)' }}>
            {csvPreview.map((item, idx) => (
              <div key={idx} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '0.15rem 0' }}>
                <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>#{idx + 1}</span> {item.originalUrl} {item.customAlias && <span style={{ opacity: 0.6 }}>(Alias: {item.customAlias})</span>}
              </div>
            ))}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.85rem' }} onClick={handleImport} disabled={loading}>
            {loading ? 'Importing...' : 'Shorten Batch'}
          </button>
        </div>
      )}
    </div>
  );
}

// ================= DASHBOARD =================
function Dashboard({ token, onViewStats }) {
  const [urls, setUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Copy state mappings to trigger localized "Copied" labels instead of alerts
  const [copiedId, setCopiedId] = useState(null);
  const [copiedStatsId, setCopiedStatsId] = useState(null);

  // Destination update state variables
  const [editingId, setEditingId] = useState(null);
  const [newDestUrl, setNewDestUrl] = useState('');

  const fetchUrls = async () => {
    try {
      const res = await fetch(`${API_BASE}/urls`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUrls(data);
      } else {
        setError('Could not retrieve URL items.');
      }
    } catch (_) {
      setError('A network failure occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUrls();

    // Automatically refetch when the user focuses back on this dashboard tab
    const handleFocus = () => {
      fetchUrls();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleDelete = async (id) => {
    if (!window.confirm('Confirming deletion of this link and all its stats logs?')) return;
    try {
      const res = await fetch(`${API_BASE}/urls/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setUrls(urls.filter(u => u._id !== id));
        setSuccess('Shortened URL successfully deleted.');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (_) {
      setError('Could not complete deletion.');
    }
  };

  const handleUpdateDest = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/urls/${id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ originalUrl: newDestUrl })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      
      setSuccess('Destination URL redirected successfully.');
      setEditingId(null);
      setNewDestUrl('');
      fetchUrls();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const copyStatsLink = (code, id) => {
    const statsUrl = `${window.location.origin}?stats=${code}`;
    navigator.clipboard.writeText(statsUrl);
    setCopiedStatsId(id);
    setTimeout(() => setCopiedStatsId(null), 2000);
  };

  const handleLinkClick = (id) => {
    setUrls(prev => prev.map(u => u._id === id ? { ...u, clickCount: (u.clickCount || 0) + 1 } : u));
  };

  // Calculate Metrics
  const totalLinks = urls.length;
  const totalClicks = urls.reduce((acc, u) => acc + (u.clickCount || 0), 0);
  const mostActiveLink = urls.length > 0 
    ? urls.reduce((max, u) => ((u.clickCount || 0) > (max.clickCount || 0) ? u : max), urls[0])
    : null;

  // Filter links by search query
  const filteredUrls = urls.filter(u => 
    u.shortCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.originalUrl.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.5rem', marginBottom: '2.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', boxShadow: '0 8px 24px rgba(168, 85, 247, 0.08)' }}>
          <div style={{ fontSize: '2.5rem', background: 'rgba(168, 85, 247, 0.1)', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px', border: '1px solid rgba(168, 85, 247, 0.15)' }}>🔗</div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Links</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{totalLinks}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', boxShadow: '0 8px 24px rgba(6, 182, 212, 0.08)' }}>
          <div style={{ fontSize: '2.5rem', background: 'rgba(6, 182, 212, 0.1)', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px', border: '1px solid rgba(6, 182, 212, 0.15)' }}>📈</div>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Clicks</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-cyan)', letterSpacing: '-0.02em' }}>{totalClicks}</div>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', boxShadow: '0 8px 24px rgba(255, 255, 255, 0.04)' }}>
          <div style={{ fontSize: '2.5rem', background: 'rgba(255, 255, 255, 0.03)', width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '14px', border: '1px solid var(--border-color)' }}>🔥</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Most Active</div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--accent-purple)' }} title={mostActiveLink ? `/r/${mostActiveLink.shortCode}` : ''}>
              {mostActiveLink ? `/r/${mostActiveLink.shortCode}` : 'None'}
            </div>
            {mostActiveLink && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{mostActiveLink.clickCount} clicks</div>}
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Shortener Hub Panel (Tabbed Inputs) */}
        <ShortenerHub 
          token={token} 
          onUrlCreated={() => {
            fetchUrls();
            setSuccess('Generated new short URL!');
            setTimeout(() => setSuccess(''), 3000);
          }} 
          onUrlsCreated={() => {
            fetchUrls();
            setSuccess('Batch URLs successfully imported!');
            setTimeout(() => setSuccess(''), 3000);
          }}
        />

        {/* Short Links table list */}
        <div className="glass-panel" style={{ minWidth: 0, padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h2 style={{ marginBottom: 0 }}>Created Links</h2>
              {!loading && (
                <span style={{ fontSize: '0.8rem', padding: '0.15rem 0.5rem', background: 'rgba(255,255,255,0.06)', borderRadius: '6px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Showing {filteredUrls.length} of {urls.length}
                </span>
              )}
            </div>
            <div className="input-icon-wrapper" style={{ maxWidth: '280px' }}>
              <span className="input-icon">🔍</span>
              <input 
                className="input-control" 
                style={{ padding: '0.45rem 1rem 0.45rem 2.2rem', fontSize: '0.85rem' }} 
                type="text" 
                placeholder="Search by code or destination..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {success && <div className="alert alert-success">{success}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <p style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-secondary)' }}>Loading your shortened links...</p>
          ) : filteredUrls.length === 0 ? (
            <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
              <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>📥</span>
              <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem', fontWeight: 600 }}>No links found.</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Try refining your search or add a new link.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="links-table">
                <thead>
                  <tr>
                    <th>Shortened Link</th>
                    <th>Destination URL</th>
                    <th style={{ textAlign: 'center' }}>Clicks</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUrls.map((url) => {
                    const isExpired = url.expiresAt && new Date() > new Date(url.expiresAt);
                    const shortUrlLink = `${window.location.protocol}//${window.location.hostname}:5000/r/${url.shortCode}`;
                    return (
                      <tr key={url._id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <a href={shortUrlLink} target="_blank" rel="noopener noreferrer" onClick={() => handleLinkClick(url._id)} style={{ fontWeight: 700, color: 'var(--accent-cyan)', textDecoration: 'none', fontSize: '1rem' }} className="short-link-anchor" title="Click to test redirect">/r/{url.shortCode}</a>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                              <button className="badge badge-info" style={{ border: 'none', cursor: 'pointer', outline: 'none' }} onClick={() => copyToClipboard(shortUrlLink, url._id)}>
                                {copiedId === url._id ? '✓ Copied' : 'Copy Link'}
                              </button>
                              <button className="badge badge-info" style={{ border: 'none', cursor: 'pointer', background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)', borderColor: 'rgba(168, 85, 247, 0.2)', outline: 'none' }} onClick={() => copyStatsLink(url.shortCode, url._id)}>
                                {copiedStatsId === url._id ? '✓ Copied Stats' : 'Share Stats'}
                              </button>
                              {isExpired ? (
                                <span className="badge badge-expired">Expired</span>
                              ) : (
                                <span className="badge badge-success">Active</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          {editingId === url._id ? (
                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                              <input className="input-control" style={{ padding: '0.45rem', fontSize: '0.85rem' }} value={newDestUrl} onChange={e => setNewDestUrl(e.target.value)} placeholder="https://example.com" />
                              <button className="btn btn-primary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem', borderRadius: '8px' }} onClick={() => handleUpdateDest(url._id)}>Save</button>
                              <button className="btn btn-secondary" style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem', borderRadius: '8px' }} onClick={() => setEditingId(null)}>Cancel</button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <span style={{ display: 'block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }} title={url.originalUrl}>
                                {url.originalUrl}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                <span>📅 {new Date(url.createdAt).toLocaleDateString()}</span>
                                <span style={{ color: 'var(--accent-purple)', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => {
                                  setEditingId(url._id);
                                  setNewDestUrl(url.originalUrl);
                                }}>
                                  Edit link
                                </span>
                              </div>
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>{url.clickCount}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', borderRadius: '8px' }} onClick={() => onViewStats(url._id)}>Stats</button>
                            <button className="btn btn-danger" style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', borderRadius: '8px' }} onClick={() => handleDelete(url._id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ================= HORIZONTAL METRIC BAR COMPONENT =================
function MetricBar({ label, count, total }) {
  const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="metric-bar-group">
      <div className="metric-bar-header">
        <span className="metric-bar-label">{label}</span>
        <span className="metric-bar-count">{count} clicks ({percentage}%)</span>
      </div>
      <div className="metric-bar-track">
        <div className="metric-bar-fill" style={{ width: `${percentage}%` }}></div>
      </div>
    </div>
  );
}

// ================= DETAILED ANALYTICS VIEWER =================
function UrlStats({ token, urlId, onBack }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Track hovered index for the SVG trend line chart
  const [activeTooltip, setActiveTooltip] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${API_BASE}/urls/${urlId}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        } else {
          setError('Failed to fetch analytics statistics.');
        }
      } catch (_) {
        setError('Network error occurred.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();

    // Automatically refetch stats when user switches back to this tab
    const handleFocus = () => {
      fetchStats();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [urlId, token]);

  if (loading) return <div className="glass-panel"><p>Generating stats report...</p></div>;
  if (error) return <div className="glass-panel"><p className="text-error">{error}</p><button className="btn btn-secondary" onClick={onBack}>Back to Dashboard</button></div>;

  const { url, clickCount, lastVisited, recentVisits, dailyTrends, browserStats, deviceStats } = stats;
  const shortUrlAddress = `${window.location.protocol}//${window.location.hostname}:5000/r/${url.shortCode}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shortUrlAddress)}`;

  // SVG Configuration
  const maxClicks = Math.max(...dailyTrends.map(d => d.clicks), 5);

  const copyStatsLink = () => {
    const statsUrl = `${window.location.origin}?stats=${url.shortCode}`;
    navigator.clipboard.writeText(statsUrl);
    alert('Public Stats link copied! Anyone can view this report.');
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <button className="btn btn-secondary" onClick={onBack}>← Back to Dashboard</button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" onClick={copyStatsLink}>Share Stats Link</button>
        </div>
      </div>
      
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0 }}>Link Insights: <span style={{ color: 'var(--accent-cyan)' }}>/r/{url.shortCode}</span></h2>
        <p style={{ fontSize: '0.9rem', marginTop: '0.25rem', wordBreak: 'break-all' }}>Redirects to: <a href={url.originalUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-purple)' }}>{url.originalUrl}</a></p>
      </div>

      {/* Stats Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '2.25rem' }}>
        
        {/* Total Clicks card */}
        <div className="glass-panel glowing-border" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '1.75rem' }}>
          <span style={{ fontSize: '3.25rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.04em' }}>{clickCount}</span>
          <span style={{ fontWeight: 700, marginTop: '0.5rem', fontSize: '1rem' }}>Total Click Count</span>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.25rem' }}>Created: {new Date(url.createdAt).toLocaleDateString()}</span>
        </div>

        {/* Last Visit card */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '1.75rem' }}>
          <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>⏱️</span>
          <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
            {lastVisited ? new Date(lastVisited).toLocaleDateString() : 'Never'}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            {lastVisited ? new Date(lastVisited).toLocaleTimeString() : ''}
          </span>
          <span style={{ fontWeight: 700, marginTop: '0.75rem' }}>Last Visited Date/Time</span>
        </div>

        {/* QR Code card */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '1.5rem' }}>
          <img src={qrCodeUrl} alt="Short Link QR Code" style={{ border: '4px solid #fff', borderRadius: '10px', width: '110px', height: '110px', boxShadow: '0 4px 15px rgba(0,0,0,0.15)' }} />
          <span style={{ fontWeight: 700, marginTop: '0.75rem', fontSize: '0.95rem' }}>QR Code Target</span>
          <a href={qrCodeUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', textDecoration: 'none', marginTop: '0.25rem', fontWeight: 600 }}>Open QR Link</a>
        </div>
      </div>

      {/* SVG Trend Line Chart with Interactive hover tooltip */}
      <div className="glass-panel" style={{ marginBottom: '2.25rem', padding: '1.75rem' }}>
        <h3 style={{ marginBottom: '1.5rem' }}>Daily Click Trends (Last 7 Days)</h3>
        <div style={{ position: 'relative', width: '100%', height: 'auto', padding: '10px 0' }}>
          <svg viewBox="0 0 600 220" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
            <defs>
              <linearGradient id="chart-grad-auth" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-purple)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--accent-purple)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
              const yPos = 170 - ratio * 140;
              const lineValue = Math.round(ratio * maxClicks);
              return (
                <g key={index}>
                  <line x1="50" y1={yPos} x2="550" y2={yPos} stroke="var(--border-color)" strokeWidth="1" strokeDasharray="4 4" />
                  <text x="15" y={yPos + 4} fill="var(--text-secondary)" fontSize="10">{lineValue}</text>
                </g>
              );
            })}

            {/* Area Fill */}
            {dailyTrends.length > 0 && (
              <polygon
                fill="url(#chart-grad-auth)"
                points={`70,170 ${dailyTrends.map((d, index) => `${index * 80 + 70},${170 - (d.clicks / maxClicks) * 140}`).join(' ')} ${6 * 80 + 70},170`}
              />
            )}

            {/* Line Graph */}
            <polyline
              fill="none"
              stroke="var(--accent-purple)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={dailyTrends.map((d, index) => {
                const x = index * 80 + 70;
                const y = 170 - (d.clicks / maxClicks) * 140;
                return `${x},${y}`;
              }).join(' ')}
            />

            {/* Interactive Hover Dots */}
            {dailyTrends.map((d, index) => {
              const x = index * 80 + 70;
              const y = 170 - (d.clicks / maxClicks) * 140;
              return (
                <g key={index} className="chart-dot-wrapper">
                  <circle cx={x} cy={y} r="5" fill="var(--accent-cyan)" stroke="#fff" strokeWidth="1.5" />
                  
                  {/* Broad invisible hit zone for easy touch / hover */}
                  <circle 
                    cx={x} 
                    cy={y} 
                    r="15" 
                    fill="transparent" 
                    onMouseEnter={() => setActiveTooltip({ x, y, clicks: d.clicks, date: d.date })}
                    onMouseLeave={() => setActiveTooltip(null)}
                  />
                  
                  <text x={x} y="195" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontWeight="600">{d.date}</text>
                </g>
              );
            })}

            {/* Floating chart tooltip */}
            {activeTooltip && (
              <g pointerEvents="none" className="animate-fade-in">
                <rect 
                  x={activeTooltip.x - 55} 
                  y={activeTooltip.y - 45} 
                  width="110" 
                  height="36" 
                  rx="8" 
                  fill="#0c0e1e" 
                  stroke="var(--accent-purple)" 
                  strokeWidth="1.5" 
                  boxShadow="0 4px 15px rgba(0,0,0,0.5)"
                />
                <text x={activeTooltip.x} y={activeTooltip.y - 32} textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
                  {activeTooltip.date}
                </text>
                <text x={activeTooltip.x} y={activeTooltip.y - 20} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="800">
                  ⚡ {activeTooltip.clicks} Clicks
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Grid: Device Breakdown & Visit Logs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
        
        {/* Device metrics progress bar breakdown */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>Platform Breakdown</h3>
          
          <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Devices</h4>
          {deviceStats.length === 0 ? <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>No device metrics recorded.</p> : (
            deviceStats.map(item => (
              <MetricBar 
                key={item._id} 
                label={item._id || 'Desktop'} 
                count={item.count} 
                total={clickCount} 
              />
            ))
          )}

          <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '1.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Browsers</h4>
          {browserStats.length === 0 ? <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>No browser metrics recorded.</p> : (
            browserStats.map(item => (
              <MetricBar 
                key={item._id} 
                label={item._id || 'Chrome'} 
                count={item.count} 
                total={clickCount} 
              />
            ))
          )}
        </div>

        {/* Visit history table */}
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>Recent Clicks</h3>
          {recentVisits.length === 0 ? (
            <p style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>No visitor records found.</p>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>IP Address</th>
                    <th>Device</th>
                    <th>Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {recentVisits.map((log) => (
                    <tr key={log._id}>
                      <td>{new Date(log.timestamp).toLocaleString()}</td>
                      <td><code style={{ background: 'rgba(0,0,0,0.25)', padding: '0.2rem 0.5rem', borderRadius: '6px', color: 'var(--accent-cyan)', border: '1px solid var(--border-color)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{log.ip}</code></td>
                      <td>{log.device}</td>
                      <td>{log.browser}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ================= PUBLIC ANALYTICS VIEWER =================
function PublicUrlStats({ code, onBack }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Track hovered index for public SVG line chart
  const [activeTooltip, setActiveTooltip] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${API_BASE}/public/urls/${code}/stats`);
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        } else {
          setError('Failed to fetch public statistics. Link may not exist.');
        }
      } catch (_) {
        setError('Network error occurred.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();

    // Automatically refetch public stats when user switches back to this tab
    const handleFocus = () => {
      fetchStats();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [code]);

  if (loading) return <div className="glass-panel"><p>Loading public statistics...</p></div>;
  if (error) return <div className="glass-panel"><p className="text-error">{error}</p><button className="btn btn-secondary" onClick={onBack}>Go to Home Page</button></div>;

  const { url, clickCount, lastVisited, recentVisits, dailyTrends, browserStats, deviceStats } = stats;
  const shortUrlAddress = `${window.location.protocol}//${window.location.hostname}:5000/r/${url.shortCode}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shortUrlAddress)}`;

  // SVG configuration
  const maxClicks = Math.max(...dailyTrends.map(d => d.clicks), 5);

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <button className="btn btn-secondary" onClick={onBack}>← Back to Home / Dashboard</button>
        <h2>Public Insights: <span style={{ color: 'var(--accent-cyan)' }}>/r/{url.shortCode}</span></h2>
      </div>

      <p style={{ fontSize: '0.95rem', marginBottom: '1.75rem', wordBreak: 'break-all' }}>Redirects to: <a href={url.originalUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-purple)', fontWeight: 600 }}>{url.originalUrl}</a></p>

      {/* Stats Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginBottom: '2.25rem' }}>
        
        <div className="glass-panel glowing-border" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '1.75rem' }}>
          <span style={{ fontSize: '3.25rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.04em' }}>{clickCount}</span>
          <span style={{ fontWeight: 700, marginTop: '0.5rem', fontSize: '1rem' }}>Total Click Count</span>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '0.25rem' }}>Created: {new Date(url.createdAt).toLocaleDateString()}</span>
        </div>

        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '1.75rem' }}>
          <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>⏱️</span>
          <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
            {lastVisited ? new Date(lastVisited).toLocaleDateString() : 'Never'}
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            {lastVisited ? new Date(lastVisited).toLocaleTimeString() : ''}
          </span>
          <span style={{ fontWeight: 700, marginTop: '0.75rem' }}>Last Visited Date/Time</span>
        </div>

        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '1.5rem' }}>
          <img src={qrCodeUrl} alt="Short Link QR Code" style={{ border: '4px solid #fff', borderRadius: '10px', width: '110px', height: '110px', boxShadow: '0 4px 15px rgba(0,0,0,0.15)' }} />
          <span style={{ fontWeight: 700, marginTop: '0.75rem', fontSize: '0.95rem' }}>QR Code</span>
          <a href={qrCodeUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', textDecoration: 'none', marginTop: '0.25rem', fontWeight: 600 }}>Open QR Link</a>
        </div>
      </div>

      {/* SVG Trend Line Chart */}
      <div className="glass-panel" style={{ marginBottom: '2.25rem', padding: '1.75rem' }}>
        <h3 style={{ marginBottom: '1.5rem' }}>Daily Click Trends (Last 7 Days)</h3>
        <div style={{ position: 'relative', width: '100%', height: 'auto', padding: '10px 0' }}>
          <svg viewBox="0 0 600 220" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
            <defs>
              <linearGradient id="chart-grad-public" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-purple)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--accent-purple)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
              const yPos = 170 - ratio * 140;
              const lineValue = Math.round(ratio * maxClicks);
              return (
                <g key={index}>
                  <line x1="50" y1={yPos} x2="550" y2={yPos} stroke="var(--border-color)" strokeWidth="1" strokeDasharray="4 4" />
                  <text x="15" y={yPos + 4} fill="var(--text-secondary)" fontSize="10">{lineValue}</text>
                </g>
              );
            })}

            {/* Area Fill */}
            {dailyTrends.length > 0 && (
              <polygon
                fill="url(#chart-grad-public)"
                points={`70,170 ${dailyTrends.map((d, index) => `${index * 80 + 70},${170 - (d.clicks / maxClicks) * 140}`).join(' ')} ${6 * 80 + 70},170`}
              />
            )}

            <polyline
              fill="none"
              stroke="var(--accent-purple)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={dailyTrends.map((d, index) => {
                const x = index * 80 + 70;
                const y = 170 - (d.clicks / maxClicks) * 140;
                return `${x},${y}`;
              }).join(' ')}
            />

            {dailyTrends.map((d, index) => {
              const x = index * 80 + 70;
              const y = 170 - (d.clicks / maxClicks) * 140;
              return (
                <g key={index} className="chart-dot-wrapper">
                  <circle cx={x} cy={y} r="5" fill="var(--accent-cyan)" stroke="#fff" strokeWidth="1.5" />
                  
                  <circle 
                    cx={x} 
                    cy={y} 
                    r="15" 
                    fill="transparent" 
                    onMouseEnter={() => setActiveTooltip({ x, y, clicks: d.clicks, date: d.date })}
                    onMouseLeave={() => setActiveTooltip(null)}
                  />
                  
                  <text x={x} y="195" textAnchor="middle" fill="var(--text-secondary)" fontSize="10" fontWeight="600">{d.date}</text>
                </g>
              );
            })}

            {activeTooltip && (
              <g pointerEvents="none" className="animate-fade-in">
                <rect 
                  x={activeTooltip.x - 55} 
                  y={activeTooltip.y - 45} 
                  width="110" 
                  height="36" 
                  rx="8" 
                  fill="#0c0e1e" 
                  stroke="var(--accent-purple)" 
                  strokeWidth="1.5" 
                />
                <text x={activeTooltip.x} y={activeTooltip.y - 32} textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700">
                  {activeTooltip.date}
                </text>
                <text x={activeTooltip.x} y={activeTooltip.y - 20} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="800">
                  ⚡ {activeTooltip.clicks} Clicks
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Grid: Device Breakdown & Visit Logs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
        
        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>Platform Breakdown</h3>
          
          <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Devices</h4>
          {deviceStats.length === 0 ? <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>No device metrics recorded.</p> : (
            deviceStats.map(item => (
              <MetricBar 
                key={item._id} 
                label={item._id || 'Desktop'} 
                count={item.count} 
                total={clickCount} 
              />
            ))
          )}

          <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '1.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Browsers</h4>
          {browserStats.length === 0 ? <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>No browser metrics recorded.</p> : (
            browserStats.map(item => (
              <MetricBar 
                key={item._id} 
                label={item._id || 'Chrome'} 
                count={item.count} 
                total={clickCount} 
              />
            ))
          )}
        </div>

        <div className="glass-panel" style={{ padding: '1.75rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>Recent Clicks</h3>
          {recentVisits.length === 0 ? (
            <p style={{ padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>No visitor records found.</p>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Device</th>
                    <th>Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {recentVisits.map((log) => (
                    <tr key={log._id}>
                      <td>{new Date(log.timestamp).toLocaleString()}</td>
                      <td>{log.device}</td>
                      <td>{log.browser}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}