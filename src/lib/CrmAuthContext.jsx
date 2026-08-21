import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';

const CrmAuthContext = createContext();
const SESSION_KEY = 'legis_crm_session';

export const CrmAuthProvider = ({ children }) => {
  const [crmUser, setCrmUser] = useState(null);
  const [crmToken, setCrmToken] = useState(null);
  const [isLoadingCrmAuth, setIsLoadingCrmAuth] = useState(true);
  // Guards against logout loops when many concurrent queries 401 at once.
  const isLoggingOut = useRef(false);

  // Hard-clears session and redirects to login. Idempotent via isLoggingOut
  // so multiple simultaneous 401s only trigger one redirect.
  const clearSessionAndRedirect = () => {
    if (isLoggingOut.current) return;
    isLoggingOut.current = true;
    localStorage.removeItem(SESSION_KEY);
    setCrmUser(null);
    setCrmToken(null);
    // Hard redirect so the auth provider fully re-initializes.
    if (window.location.pathname !== '/crm/login') {
      window.location.href = '/crm/login';
    } else {
      isLoggingOut.current = false;
    }
  };

  // On mount: load stored session and validate the token is still alive
  // before trusting it. An expired token (8h TTL) would otherwise leave the
  // user "logged in" while every authenticated call 401s.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = localStorage.getItem(SESSION_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          const user = parsed.user || null;
          const token = parsed.token || null;
          if (token) {
            try {
              await base44.functions.invoke('crmAuth', { action: 'heartbeat', _token: token });
              if (!cancelled) {
                setCrmUser(user);
                setCrmToken(token);
              }
            } catch {
              // Token expired/invalid — drop the stale session silently.
              localStorage.removeItem(SESSION_KEY);
            }
          } else if (!cancelled) {
            setCrmUser(user);
          }
        }
      } catch {
        localStorage.removeItem(SESSION_KEY);
      }
      if (!cancelled) setIsLoadingCrmAuth(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const crmLogin = async (nome_usuario, senha) => {
    const res = await base44.functions.invoke('crmAuth', { action: 'login', nome_usuario, senha });
    const { user, token } = res.data;
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user, token }));
    isLoggingOut.current = false;
    setCrmUser(user);
    setCrmToken(token);
    return user;
  };

  const crmLogout = () => {
    try {
      if (crmToken) {
        base44.functions.invoke('crmAuth', { action: 'logout', _token: crmToken }).catch(() => {});
      }
    } catch {}
    localStorage.removeItem(SESSION_KEY);
    setCrmUser(null);
    setCrmToken(null);
  };

  // Heartbeat: ping every 60s while logged in to track active session
  useEffect(() => {
    if (!crmUser || !crmToken) return;
    const beat = () => {
      base44.functions.invoke('crmAuth', { action: 'heartbeat', _token: crmToken }).catch(() => {});
    };
    beat(); // immediate
    const interval = setInterval(beat, 60000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') beat();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [crmUser, crmToken]);

  // Wraps base44.functions.invoke with automatic JWT token injection.
  // Intercepts 401 (expired/invalid token) and redirects to login instead of
  // letting pages render "Erro ao carregar dados".
  const crmInvoke = async (functionName, payload) => {
    try {
      return await base44.functions.invoke(functionName, { ...payload, _token: crmToken });
    } catch (err) {
      if (err?.response?.status === 401) {
        clearSessionAndRedirect();
      }
      throw err;
    }
  };

  return (
    <CrmAuthContext.Provider value={{ crmUser, crmToken, isLoadingCrmAuth, crmLogin, crmLogout, crmInvoke, isCrmAuthenticated: !!crmUser }}>
      {children}
    </CrmAuthContext.Provider>
  );
};

export const useCrmAuth = () => {
  const context = useContext(CrmAuthContext);
  if (!context) throw new Error('useCrmAuth must be used within a CrmAuthProvider');
  return context;
};