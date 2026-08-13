import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const CrmAuthContext = createContext();
const SESSION_KEY = 'legis_crm_session';

export const CrmAuthProvider = ({ children }) => {
  const [crmUser, setCrmUser] = useState(null);
  const [isLoadingCrmAuth, setIsLoadingCrmAuth] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) setCrmUser(JSON.parse(stored));
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
    setIsLoadingCrmAuth(false);
  }, []);

  const crmLogin = async (nome_usuario, senha) => {
    const res = await base44.functions.invoke('crmAuth', { action: 'login', nome_usuario, senha });
    const user = res.data.user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setCrmUser(user);
    return user;
  };

  const crmLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setCrmUser(null);
  };

  return (
    <CrmAuthContext.Provider value={{ crmUser, isLoadingCrmAuth, crmLogin, crmLogout, isCrmAuthenticated: !!crmUser }}>
      {children}
    </CrmAuthContext.Provider>
  );
};

export const useCrmAuth = () => {
  const context = useContext(CrmAuthContext);
  if (!context) throw new Error('useCrmAuth must be used within a CrmAuthProvider');
  return context;
};