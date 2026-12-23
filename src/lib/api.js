const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

const getHeaders = () => {
  const token = localStorage.getItem('adminToken');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// Returns raw Response (no auto-throw) — used when caller needs custom error handling
export const apiRequest = (path, options = {}) =>
  fetch(`${API_BASE}${path}`, {
    headers: getHeaders(),
    ...options,
  });

const apiFetch = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: getHeaders(),
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
};



export const login = (email, password) =>
  apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

// Step two of login when 2FA is on: authenticator code or backup code.
export const login2fa = (mfaToken, code) =>
  apiFetch('/api/auth/login/2fa', {
    method: 'POST',
    body: JSON.stringify({ mfaToken, code }),
  });

// ── Two-factor authentication (own account) ──
const postJson = (path, body) => apiFetch(path, { method: 'POST', body: JSON.stringify(body || {}) });
export const get2faStatus = () => apiFetch('/api/auth/2fa/status');
export const setup2fa = (name) => postJson('/api/auth/2fa/setup', { name });
export const verify2faSetup = (id, code) => postJson('/api/auth/2fa/verify', { id, code });
export const remove2faDevice = (id, password) => postJson(`/api/auth/2fa/authenticators/${id}/remove`, { password });
export const disable2fa = (password, code) => postJson('/api/auth/2fa/disable', { password, code });
export const regenerateBackupCodes = (password) => postJson('/api/auth/2fa/backup-codes', { password });
export const resetUser2fa = (userId) => postJson(`/api/users/${userId}/reset-2fa`);

export const getExecutiveSummary = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/executive-summary?${params}`);
};

export const getAudienceOverview = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/audience-overview?${params}`);
};

export const getConfiguratorFunnel = (configurator, from, to) => {
  const params = new URLSearchParams({ configurator });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/configurator-funnel?${params}`);
};

export const getExitPoints = (configurator, from, to) => {
  const params = new URLSearchParams({ configurator });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/exit-points?${params}`);
};

export const getJourneySummary = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/journey-summary?${params}`);
};

export const getConversionRates = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/conversion-rates?${params}`);
};

export const getEntryRate = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/entry-rate?${params}`);
};

export const getAudienceGrowth = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/audience-growth?${params}`);
};

export const updateProfile = (payload) =>
  apiFetch('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });

// section: 'configurator' (everyone who used a configurator, incl. their studentlife.dk history)
// or 'website' (studentlife.dk visitors who never went to a configurator).
export const getVisitors = ({ page = 1, limit = 20, search = '', educationType = '', packageType = '', purchased = '', section = '' } = {}) => {
  const params = new URLSearchParams({ page, limit });
  if (section) params.set('section', section);
  if (search) params.set('search', search);
  if (educationType) params.set('educationType', educationType);
  if (packageType) params.set('packageType', packageType);
  if (purchased) params.set('purchased', purchased);
  return apiFetch(`/api/reports/visitors?${params}`);
};

export const getVisitorDetails = (id) => apiFetch(`/api/visitor/${id}`);
export const getVisitorRecordings = (id) => apiFetch(`/api/recordings/visitor/${id}`);
export const getRecordingPlayback = (id) => apiFetch(`/api/recordings/play/${id}`);

// Google Analytics 4 Data API
export const getGAStatus = () => apiFetch('/api/ga/status');
export const getGAAuthUrl = () => apiFetch('/api/ga/auth-url');
export const disconnectGA = () => apiFetch('/api/ga/disconnect', { method: 'POST' });
export const getGARealtime = () => apiFetch('/api/ga/realtime');
export const getGASummary = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/ga/summary?${params}`);
};
export const getGAReport = (type, from, to, limit = 250) => {
  const params = new URLSearchParams({ type, limit: String(limit) });
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/ga/report?${params}`);
};

// studentlife.dk (WordPress) website: pages, sources, actions and the step into the configurator.
export const getWebsiteOverview = (from, to) => {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  return apiFetch(`/api/reports/website-overview?${params}`);
};
