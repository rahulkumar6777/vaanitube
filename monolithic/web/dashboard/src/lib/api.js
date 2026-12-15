const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const normalizeError = async (response) => {
  let payload;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const message = payload?.message || payload?.error || "Something went wrong";
  const error = new Error(message);
  error.status = response.status;
  error.payload = payload;
  return error;
};

export const apiFetch = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});

  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    throw await normalizeError(response);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
};

const authHeaders = (accessToken) => (accessToken ? { Authorization: `Bearer ${accessToken}` } : {});

export const authApi = {
  legalVersions: () => apiFetch("/v1/legal"),
  legalUrl: (name, version) => `${API_BASE_URL}/v1/legal/${name}?version=${encodeURIComponent(version)}`,
  login: (payload) =>
    apiFetch("/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  refreshToken: () =>
    apiFetch("/v1/auth/refresh/token", {
      method: "POST",
    }),

  logout: () => apiFetch("/v1/auth/logout", { method: "POST" }),

  initViewerSignup: (payload) =>
    apiFetch("/v1/auth/register/viewer-init", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  initCreatorSignup: (payload) =>
    apiFetch("/v1/auth/register/creator-init", {
      method: "POST",
      body: payload,
    }),

  verifySignup: (payload) =>
    apiFetch("/v1/auth/register/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const channelApi = {
  initPayment: (payload, accessToken) =>
    apiFetch("/v1/channels/payment/init", {
      method: "POST",
      headers: authHeaders(accessToken),
      body: JSON.stringify(payload),
    }),

  verifyPayment: (payload, accessToken) =>
    apiFetch("/v1/channels/payment/verify", {
      method: "POST",
      headers: authHeaders(accessToken),
      body: JSON.stringify(payload),
    }),
};
