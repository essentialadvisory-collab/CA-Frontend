const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

const TOKEN_KEY = 'rightpro_token';
const USER_KEY = 'rightpro_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export class ApiClientError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Identical GET requests already on their way share one network call (e.g. the layout and the
// page both asking for /auth/me at the same moment).
const inflight = new Map();

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  if (method === 'GET' && !options.body) {
    const key = `${getStoredToken() || ''}|${path}`;
    if (inflight.has(key)) return inflight.get(key);
    const promise = sendRequest(path, options).finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  }
  return sendRequest(path, options);
}

async function sendRequest(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // The server ended this login (password changed, account suspended, token revoked):
    // drop the stored session and let the app send the user to sign in.
    const code = data.details?.code;
    if (token && (code === 'session_ended' || code === 'account_suspended')) {
      clearStoredSession();
      sessionStorage.setItem('rightpro_session_notice', data.message || 'Your session has ended. Please sign in again.');
      window.dispatchEvent(new CustomEvent('rightpro:session-ended', { detail: { code, message: data.message } }));
    }
    throw new ApiClientError(
      data.message || `Request failed with status ${response.status}`,
      response.status,
      data.details || (data.duplicateWarning ? { duplicateWarning: true } : null)
    );
  }
  return data;
}

export async function uploadDocument(file, folder) {
  const formData = new FormData();
  formData.append('document', file);
  if (folder) formData.append('folder', folder);
  return apiRequest('/storage/upload', { method: 'POST', body: formData });
}

// Signed links last 15 minutes; reuse one for 12 so avatars on every page cost no extra calls.
const SIGNED_TTL_MS = 12 * 60 * 1000;
const signedCache = new Map();

/** Short-lived URL for a private file (e.g. the user's own profile photo), without opening it. */
export async function getSignedUrl(filePath) {
  const hit = signedCache.get(filePath);
  if (hit && hit.until > Date.now()) return hit.promise;
  const promise = fetchSignedUrl(filePath);
  signedCache.set(filePath, { until: Date.now() + SIGNED_TTL_MS, promise });
  promise.then((url) => { if (!url) signedCache.delete(filePath); }, () => signedCache.delete(filePath));
  return promise;
}

async function fetchSignedUrl(filePath) {
  const data = await apiRequest('/storage/signed-url', {
    method: 'POST',
    body: JSON.stringify({ filePath }),
  });
  return data?.signedUrl || '';
}

export async function getSignedDocumentUrl(filePath) {
  const data = await apiRequest('/storage/signed-url', {
    method: 'POST',
    body: JSON.stringify({ filePath }),
  });
  if (data?.signedUrl) {
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }
  return data;
}

export const utilsApi = {
  lookupPincode: (pin) => apiRequest(`/utils/pincode/${encodeURIComponent(pin)}`, { method: 'GET' }),
};

export const authApi = {
  login: ({ email, password, expected_role }) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, expected_role }) }),
  verifyTwoFactor: ({ challenge, code }) =>
    apiRequest('/auth/login/2fa', { method: 'POST', body: JSON.stringify({ challenge, code }) }),
  connectLinkedIn: (access_token) =>
    apiRequest('/auth/trust/linkedin', { method: 'POST', body: JSON.stringify({ access_token }) }),
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  googleLogin: ({ access_token, expected_role, consent_accepted = false }) =>
    apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ access_token, expected_role, consent_accepted }),
    }),
  getMe: () => apiRequest('/auth/me', { method: 'GET' }),
  switchRole: (mode) =>
    apiRequest('/auth/switch-role', { method: 'POST', body: JSON.stringify({ mode }) }),
  checkUsername: (username) =>
    apiRequest(`/auth/username-available?username=${encodeURIComponent(username)}`, { method: 'GET' }),
  updateUsername: (username) =>
    apiRequest('/auth/username', { method: 'PATCH', body: JSON.stringify({ username }) }),
  sendVerification: () => apiRequest('/auth/send-verification', { method: 'POST' }),
  verifyEmailToken: (token) =>
    apiRequest(`/auth/verify-email?token=${encodeURIComponent(token)}`, { method: 'GET' }),
  forgotPassword: (email) =>
    apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: ({ token, new_password }) =>
    apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, new_password }) }),
  changePassword: (payload) =>
    apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  updateProfile: (payload) =>
    apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updateTaxInfo: (payload) =>
    apiRequest('/auth/tax-info', { method: 'PATCH', body: JSON.stringify(payload) }),
  connectTrust: (provider, connected) =>
    apiRequest('/auth/trust/connect', { method: 'POST', body: JSON.stringify({ provider, connected }) }),
  updateProfilePhoto: (filePath) =>
    apiRequest('/auth/profile-photo', { method: 'PATCH', body: JSON.stringify({ filePath }) }),
  toggle2FA: (enabled, password) =>
    apiRequest('/auth/2fa/toggle', { method: 'POST', body: JSON.stringify({ enabled, password }) }),
  deactivateAccount: () => apiRequest('/auth/deactivate', { method: 'POST' }),
};

export const profilesApi = {
  getCategories: () => apiRequest('/profiles/categories', { method: 'GET' }),
  getStrengthConfig: (audience) =>
    apiRequest(`/profiles/strength-config${audience === 'business' ? '?audience=business' : ''}`, { method: 'GET' }),
  suggestSkills: (text) =>
    apiRequest('/profiles/professional/suggest-skills', { method: 'POST', body: JSON.stringify({ text }) }),
  getMyProfessionalProfile: () => apiRequest('/profiles/professional/me', { method: 'GET' }),
  updateMyProfessionalProfile: (payload) =>
    apiRequest('/profiles/professional/me', { method: 'PUT', body: JSON.stringify(payload) }),
  getAdminKycRequests: (status) => {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/profiles/admin/kyc-requests${qs}`, { method: 'GET' });
  },
  verifyProfessionalKyc: (userId, payload) =>
    apiRequest(`/profiles/admin/verify/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export const requirementsApi = {
  analyseRequirement: (description) =>
    apiRequest('/requirements/analyse', { method: 'POST', body: JSON.stringify({ description }) }),
  createRequirement: (payload) =>
    apiRequest('/requirements', { method: 'POST', body: JSON.stringify(payload) }),
  getMyBusinessRequirements: () => apiRequest('/requirements/business/my', { method: 'GET' }),
  getMatchedRequirementsForProfessional: () =>
    apiRequest('/requirements/professional/matched', { method: 'GET' }),
  getSavedRequirements: () => apiRequest('/requirements/professional/saved', { method: 'GET' }),
  save: (id) => apiRequest(`/requirements/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  unsave: (id) => apiRequest(`/requirements/${encodeURIComponent(id)}/save`, { method: 'DELETE' }),
  getQuestions: (id) => apiRequest(`/requirements/${encodeURIComponent(id)}/questions`, { method: 'GET' }),
  askQuestion: (id, question) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/questions`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),
  answerQuestion: (id, questionId, answer) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/questions/${encodeURIComponent(questionId)}/answer`, {
      method: 'PATCH',
      body: JSON.stringify({ answer }),
    }),
  getRequirementById: (id) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}`, { method: 'GET' }),
  updateRequirementStatus: (id, status) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  renewRequirement: (id) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/renew`, { method: 'POST' }),
  publishRequirement: (id) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/publish`, { method: 'POST' }),
  adminManualMatch: (id, professional_id) =>
    apiRequest(`/requirements/${encodeURIComponent(id)}/manual-match`, {
      method: 'POST',
      body: JSON.stringify({ professional_id }),
    }),
};

export const proposalsApi = {
  create: (payload) => apiRequest('/proposals', { method: 'POST', body: JSON.stringify(payload) }),
  my: () => apiRequest('/proposals/my', { method: 'GET' }),
  forRequirement: (requirementId) =>
    apiRequest(`/proposals/requirement/${encodeURIComponent(requirementId)}`, { method: 'GET' }),
  accept: (id) => apiRequest(`/proposals/${encodeURIComponent(id)}/accept`, { method: 'PATCH' }),
  receivedForBusiness: () => apiRequest('/proposals/business/received', { method: 'GET' }),
  conversations: () => apiRequest('/proposals/conversations', { method: 'GET' }),
  professionalProfile: (proposalId) =>
    apiRequest(`/proposals/${encodeURIComponent(proposalId)}/professional`, { method: 'GET' }),
  getMessages: (id) => apiRequest(`/proposals/${encodeURIComponent(id)}/messages`, { method: 'GET' }),
  sendMessage: (id, body) =>
    apiRequest(`/proposals/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
};

export const assignmentsApi = {
  my: () => apiRequest('/assignments/my', { method: 'GET' }),
  reviewsReceived: () => apiRequest('/assignments/reviews/received', { method: 'GET' }),
  updateStatus: (id, status) =>
    apiRequest(`/assignments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  review: (id, payload) =>
    apiRequest(`/assignments/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const plansApi = {
  list: () => apiRequest('/plans', { method: 'GET' }),
  validatePromo: (code) =>
    apiRequest('/plans/validate-promo', { method: 'POST', body: JSON.stringify({ code }) }),
  subscribe: (payload) =>
    apiRequest('/plans/subscribe', { method: 'POST', body: JSON.stringify(payload) }),
  billing: () => apiRequest('/plans/billing', { method: 'GET' }),
};

export const notificationsApi = {
  list: () => apiRequest('/notifications', { method: 'GET' }),
  markRead: (id) => apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  getPreferences: () => apiRequest('/notifications/preferences', { method: 'GET' }),
  updatePreferences: (payload) =>
    apiRequest('/notifications/preferences', { method: 'PUT', body: JSON.stringify(payload) }),
};

const qs = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') search.set(k, v);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
};

export const supportApi = {
  list: () => apiRequest('/support/tickets', { method: 'GET' }),
  get: (id) => apiRequest(`/support/tickets/${encodeURIComponent(id)}`, { method: 'GET' }),
  create: (payload) => apiRequest('/support/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  // Public Contact Us / Grievance Redressal form (works without signing in).
  contact: (payload) => apiRequest('/support/contact', { method: 'POST', body: JSON.stringify(payload) }),
  reply: (id, body) =>
    apiRequest(`/support/tickets/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ body }) }),
  close: (id) => apiRequest(`/support/tickets/${encodeURIComponent(id)}/close`, { method: 'POST' }),
  adminList: (filters) => apiRequest(`/support/admin/tickets${qs(filters)}`, { method: 'GET' }),
  adminGet: (id) => apiRequest(`/support/admin/tickets/${encodeURIComponent(id)}`, { method: 'GET' }),
  adminReply: (id, body, status) =>
    apiRequest(`/support/admin/tickets/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body, ...(status ? { status } : {}) }),
    }),
  adminUpdate: (id, changes) =>
    apiRequest(`/support/admin/tickets/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(changes) }),
};

export const disputesApi = {
  create: (payload) => apiRequest('/disputes', { method: 'POST', body: JSON.stringify(payload) }),
  my: () => apiRequest('/disputes/my', { method: 'GET' }),
  get: (id) => apiRequest(`/disputes/${encodeURIComponent(id)}`, { method: 'GET' }),
  reply: (id, body) =>
    apiRequest(`/disputes/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ body }) }),
};

/**
 * POSTs to a Server-Sent Events endpoint that sends {"delta"} chunks and a final {"done"} event.
 * Calls onDelta(text) as words arrive and resolves with the done event. Throws ApiClientError
 * if the stream can't start, reports an error, or ends without finishing.
 */
async function streamEvents(path, body, { onDelta, signal } = {}) {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new ApiClientError(data.message || `Request failed with status ${response.status}`, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop();
    for (const event of events) {
      const line = event.trim();
      if (!line.startsWith('data:')) continue;
      let data;
      try {
        data = JSON.parse(line.slice(5).trim());
      } catch {
        continue;
      }
      if (data.delta) onDelta?.(data.delta);
      else if (data.done) result = data;
      else if (data.error) throw new ApiClientError(data.error, 502);
    }
  }

  if (!result) throw new ApiClientError('AI stream ended unexpectedly', 502);
  return result;
}

/** Personal dashboard assistant: answers from the signed-in user's own data. */
export const assistantApi = {
  stream: ({ message, history }, opts) => streamEvents('/assistant/stream', { message, history }, opts),
};

export const aiApi = {
  chat: ({ message, history, currentPath, userRole }) =>
    apiRequest('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history, currentPath, userRole }),
    }),
  /**
   * Streams the chat reply. Calls onDelta(text) as words arrive and resolves with
   * { suggestedAction, provider } when done. Throws ApiClientError if the stream can't start.
   */
  chatStream: ({ message, history, currentPath, userRole }, { onDelta, signal } = {}) =>
    streamEvents('/ai/chat/stream', { message, history, currentPath, userRole }, { onDelta, signal }),
  profileQuestions: (text) =>
    apiRequest('/ai/profile-questions', { method: 'POST', body: JSON.stringify({ text }) }),
  generateProfile: (payload) =>
    apiRequest('/ai/generate-profile', { method: 'POST', body: JSON.stringify(payload) }),
  redraftAchievement: (text) =>
    apiRequest('/ai/redraft-achievement', { method: 'POST', body: JSON.stringify({ text }) }),
  requirementQuestions: (text) =>
    apiRequest('/ai/requirement-questions', { method: 'POST', body: JSON.stringify({ text }) }),
  generateRequirement: (payload) =>
    apiRequest('/ai/generate-requirement', { method: 'POST', body: JSON.stringify(payload) }),
  draftBusinessActivities: (payload) =>
    apiRequest('/ai/draft-business-activities', { method: 'POST', body: JSON.stringify(payload) }),
  draftExperienceOverview: (payload) =>
    apiRequest('/ai/draft-experience-overview', { method: 'POST', body: JSON.stringify(payload) }),
};

export const adminApi = {
  getStats: () => apiRequest('/admin/stats', { method: 'GET' }),
  getUsers: ({ role, is_active, search } = {}) => {
    const params = new URLSearchParams();
    if (role && role !== 'all') params.set('role', role);
    if (is_active !== undefined && is_active !== '') params.set('is_active', String(is_active));
    if (search) params.set('search', search);
    const qs = params.toString();
    return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  updateUserStatus: (userId, is_active) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active }),
    }),
  getCategories: () => apiRequest('/admin/categories', { method: 'GET' }),
  createCategory: (payload) =>
    apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  bulkCreateCategories: (categories) =>
    apiRequest('/admin/categories/bulk', { method: 'POST', body: JSON.stringify({ categories }) }),
  updateCategory: (id, payload) =>
    apiRequest(`/admin/categories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getRequirements: (status) => {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/admin/requirements${qs}`, { method: 'GET' });
  },
  aiAnalyze: ({ prompt, focus }) =>
    apiRequest('/admin/ai-analyze', { method: 'POST', body: JSON.stringify({ prompt, focus }) }),
  getProfilePhotos: (status) =>
    apiRequest(`/admin/profile-photos${status ? `?status=${encodeURIComponent(status)}` : ''}`, { method: 'GET' }),
  myPermissions: () => apiRequest('/admin/me/permissions', { method: 'GET' }),
  deleteUser: (userId, confirmEmail) =>
    apiRequest(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      body: JSON.stringify({ confirm_email: confirmEmail }),
    }),
  getDispute: (id) => apiRequest(`/admin/disputes/${encodeURIComponent(id)}`, { method: 'GET' }),
  replyDispute: (id, body, status) =>
    apiRequest(`/admin/disputes/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body, ...(status ? { status } : {}) }),
    }),
  getBroadcasts: () => apiRequest('/admin/broadcasts', { method: 'GET' }),
  sendBroadcast: (payload) => apiRequest('/admin/broadcasts', { method: 'POST', body: JSON.stringify(payload) }),
  getPromoCodes: () => apiRequest('/admin/promo-codes', { method: 'GET' }),
  createPromoCode: (payload) => apiRequest('/admin/promo-codes', { method: 'POST', body: JSON.stringify(payload) }),
  updatePromoCode: (id, payload) =>
    apiRequest(`/admin/promo-codes/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getTeam: () => apiRequest('/admin/team', { method: 'GET' }),
  inviteTeamMember: (payload) => apiRequest('/admin/team', { method: 'POST', body: JSON.stringify(payload) }),
  updateTeamMember: (id, payload) =>
    apiRequest(`/admin/team/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  removeTeamMember: (id) => apiRequest(`/admin/team/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  moderateProfilePhoto: (userId, payload) =>
    apiRequest(`/admin/profile-photos/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getDisputes: () => apiRequest('/admin/disputes', { method: 'GET' }),
  updateDispute: (id, payload) =>
    apiRequest(`/admin/disputes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getRevenue: () => apiRequest('/admin/revenue', { method: 'GET' }),
  getEscalations: () => apiRequest('/admin/escalations', { method: 'GET' }),
  resolveEscalation: (id, reason, note) =>
    apiRequest(`/admin/escalations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ reason, note }),
    }),
  getSettings: () => apiRequest('/admin/settings', { method: 'GET' }),
  updateSetting: (key, value) =>
    apiRequest('/admin/settings', { method: 'PUT', body: JSON.stringify({ key, value }) }),
};
