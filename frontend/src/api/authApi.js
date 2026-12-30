import { apiRequest } from './client.js';

export const authApi = {
  getCurrentUser() {
    return apiRequest('/auth/me', { method: 'GET' });
  },

  login({ email, password, rememberMe }) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password, rememberMe },
    });
  },

  register({ fullName, email, password }) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: { fullName, email, password },
    });
  },

  logout() {
    return apiRequest('/auth/logout', { method: 'POST' });
  },

  forgotPassword(email) {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  updateTheme(theme) {
    return apiRequest('/auth/theme', {
      method: 'PATCH',
      body: { theme },
    });
  },
};
