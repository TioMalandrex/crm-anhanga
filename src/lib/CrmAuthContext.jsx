import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const CrmAuthContext = createContext();
const SESSION_KEY = 'legis_crm_session';

export const CrmAuthProvider = ({ children }) => {
  const [crmUser, setCrmUser] = useState(null);
  const [crmToken, setCrmToken] = useState(null);
  const [isLoadingCrmAuth, setIsLoadingCrmAuth] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setCrmUser(parsed.user || null);
        setCrmToken(parsed.token || null);
      }
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
    setIsLoadingCrmAuth(false);
  }, []);

  const crmLogin = async (nome_usuario, senha) => {
    const res = await base44.functions.invoke('crmAuth', { action: 'login', nome_usuario, senha });
    const { user, token } = res.data;
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user, token }));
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

  // Wraps base44.functions.invoke with automatic JWT token injection
  const crmInvoke = async (functionName, payload) => {
    return base44.functions.invoke(functionName, { ...payload, _token: crmToken });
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