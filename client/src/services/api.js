const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api');

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // If Authorization token exists in localStorage fallback, send it as Bearer header
  const token = localStorage.getItem('cipms_token');
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
    credentials: 'include' // Send HTTP-only cookie automatically
  };

  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch (netErr) {
    // Network failure (server offline, port unreachable, DNS/CORS issue)
    const error = new Error(
      'Unable to connect to CIPMS backend server. Please verify the backend API server is running on port 5000.'
    );
    error.isNetworkError = true;
    error.originalError = netErr;
    throw error;
  }

  // Handle proxy gateway errors when backend target is down
  if (response.status === 502 || response.status === 504) {
    const error = new Error(
      'Unable to reach CIPMS backend API (Port 5000). Please ensure the backend server is running.'
    );
    error.status = response.status;
    error.isNetworkError = true;
    throw error;
  }

  // If response is CSV or blob
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('text/csv')) {
    if (!response.ok) throw new Error('Failed to download report.');
    return response.blob();
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  get: (endpoint, options) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options) => request(endpoint, { method: 'POST', body, ...options }),
  put: (endpoint, body, options) => request(endpoint, { method: 'PUT', body, ...options }),
  patch: (endpoint, body, options) => request(endpoint, { method: 'PATCH', body, ...options }),
  delete: (endpoint, options) => request(endpoint, { method: 'DELETE', ...options })
};

export default api;
