import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  subscribeToAuthChanges, 
  loginUser, 
  signupUser, 
  logoutUser, 
  resetPassword,
  isFirebaseConfigured 
} from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = subscribeToAuthChanges((currentUser) => {
      if (isMounted) {
        setUser(currentUser);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const u = await loginUser(email, password);
      setUser(u);
      return u;
    } catch (err) {
      setAuthError(err.message || 'Login failed');
      throw err;
    }
  };

  const signup = async (name, email, password) => {
    setAuthError(null);
    try {
      const u = await signupUser(name, email, password);
      setUser(u);
      return u;
    } catch (err) {
      setAuthError(err.message || 'Signup failed');
      throw err;
    }
  };

  const logout = async () => {
    setAuthError(null);
    try {
      await logoutUser();
      setUser(null);
    } catch (err) {
      setAuthError(err.message || 'Logout failed');
      throw err;
    }
  };

  const sendReset = async (email) => {
    setAuthError(null);
    try {
      await resetPassword(email);
    } catch (err) {
      setAuthError(err.message || 'Password reset failed');
      throw err;
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        isFirebaseConfigured,
        login,
        signup,
        logout,
        resetPassword: sendReset,
        clearAuthError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
