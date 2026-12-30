import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi.js';

const AuthContext = createContext(null);
const PREVIEW_FLAG = 'mt_sample_preview';

const SAMPLE_USER = {
  id: 'sample-user',
  fullName: 'Kasun Perera',
  email: 'sample.preview@local',
  currencyCode: 'LKR',
  timezone: 'Asia/Colombo',
  themePreference: 'system',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isSampleMode, setIsSampleMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const sampleEnabled = sessionStorage.getItem(PREVIEW_FLAG) === 'true';
      if (sampleEnabled) {
        setUser(SAMPLE_USER);
        setIsSampleMode(true);
        setLoading(false);
        return;
      }

      const res = await authApi.getCurrentUser();
      setUser(res.data.user);
      setIsSampleMode(false);
    } catch {
      setUser(null);
      setIsSampleMode(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (credentials) => {
    sessionStorage.removeItem(PREVIEW_FLAG);
    const res = await authApi.login(credentials);
    setUser(res.data.user);
    setIsSampleMode(false);
    return res.data.user;
  };

  const register = async (payload) => {
    sessionStorage.removeItem(PREVIEW_FLAG);
    const res = await authApi.register(payload);
    setUser(res.data.user);
    setIsSampleMode(false);
    return res.data.user;
  };

  const enterSampleMode = () => {
    sessionStorage.setItem(PREVIEW_FLAG, 'true');
    setUser(SAMPLE_USER);
    setIsSampleMode(true);
  };

  const logout = async () => {
    sessionStorage.removeItem(PREVIEW_FLAG);
    if (!isSampleMode) {
      try {
        await authApi.logout();
      } catch {
        // Clear local state even if backend is offline
      }
    }
    setUser(null);
    setIsSampleMode(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isSampleMode,
        loading,
        login,
        register,
        logout,
        enterSampleMode,
        refreshUser: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return context;
}
