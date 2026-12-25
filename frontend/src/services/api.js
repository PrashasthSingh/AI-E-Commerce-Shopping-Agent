const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `HTTP error! status: ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error(`[API ERROR] ${options.method || 'GET'} ${endpoint}:`, err.message);
    if (err.message.includes('Failed to fetch') || err.name === 'TypeError') {
      throw new Error(`Cannot reach the shopping API at ${BASE_URL}.`);
    }
    throw err;
  }
}

export const api = {
  getHealth: () => request('/health'),
  
  // Catalog APIs
  getProducts: () => request('/products'),
  getProductById: (id) => request(`/products/${id}`),
  searchProducts: (params) => request('/products/search', { method: 'POST', body: JSON.stringify(params) }),
  recommendProduct: (params) => request('/products/recommend', { method: 'POST', body: JSON.stringify(params) }),

  // Agent Chat API
  sendAgentChat: (message) => request('/agent/chat', { method: 'POST', body: JSON.stringify({ message }) }),

  // Order APIs
  createOrder: (params) => request('/orders', { method: 'POST', body: JSON.stringify(params) }),
  getOrders: () => request('/orders'),
  getOrderById: (orderId) => request(`/orders/${orderId}`),
  approveOrder: (orderId) => request(`/orders/${orderId}/approve`, { method: 'POST' }),
  rejectOrder: (orderId) => request(`/orders/${orderId}/reject`, { method: 'POST' }),

  // Payment APIs
  createPaymentOrder: (orderId) => request('/payments/create', { method: 'POST', body: JSON.stringify({ orderId }) }),
  verifyPayment: (params) => request('/payments/verify', { method: 'POST', body: JSON.stringify(params) }),

  // Audit Logs API
  getAuditLogs: (orderId) => request(orderId ? `/audit/order/${encodeURIComponent(orderId)}` : '/audit'),
};
