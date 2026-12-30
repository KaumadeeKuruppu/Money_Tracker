import { apiRequest } from './client.js';

export const dashboardApi = {
  getSummary({ period = 'month', date, search = '', type = 'all' } = {}) {
    const params = new URLSearchParams({ period });
    if (date) params.set('date', date);
    if (search.trim()) params.set('search', search.trim());
    if (type && type !== 'all') params.set('type', type);

    return apiRequest(`/dashboard/summary?${params.toString()}`, { method: 'GET' });
  },

  createTransaction(payload) {
    return apiRequest('/dashboard/transactions', {
      method: 'POST',
      body: payload,
    });
  },
};
