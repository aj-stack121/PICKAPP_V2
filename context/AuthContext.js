// context/AuthContext.js
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = React.createContext();

// Demo password rules (easy to swap for real backend later)
const DEMO_PASSWORDS = {
  parent: 'parent',
  staff: 'staff',
  admin: 'admin',
};

export function AuthProvider({ children }) {
  const [state, dispatch] = React.useReducer(
    (prev, action) => {
      switch (action.type) {
        case 'RESTORE_TOKEN':
          return {
            ...prev,
            isLoading: false,
            userToken: action.token,
            userRole: action.role,
            email: action.email,
          };
        case 'SIGN_IN':
          return {
            ...prev,
            isSignout: false,
            userToken: action.token,
            userRole: action.role,
            email: action.email,
          };
        case 'SIGN_OUT':
          return { ...prev, isSignout: true, userToken: null, userRole: null, email: null };
        default:
          return prev;
      }
    },
    { isLoading: true, isSignout: false, userToken: null, userRole: null, email: null }
  );

  React.useEffect(() => {
    (async () => {
      try {
        const [token, role, email] = await Promise.all([
          AsyncStorage.getItem('token'),
          AsyncStorage.getItem('role'),
          AsyncStorage.getItem('email'),
        ]);
        dispatch({ type: 'RESTORE_TOKEN', token, role, email });
      } catch {
        dispatch({ type: 'RESTORE_TOKEN', token: null, role: null, email: null });
      }
    })();
  }, []);

  // Enforce role-based demo passwords:
  // parent -> "parent", staff -> "staff", admin -> "admin"
  const signIn = async ({ email, password, role }) => {
    const normalizedRole = (role || 'parent').toLowerCase();
    const expected = DEMO_PASSWORDS[normalizedRole];

    if (!expected) {
      throw new Error('Unknown role');
    }
    if (password !== expected) {
      // Let the caller show a friendly message
      throw new Error(`Invalid password for ${normalizedRole}`);
    }

    const token = `${normalizedRole}-token-${Date.now()}`;
    await AsyncStorage.multiSet([
      ['token', token],
      ['role', normalizedRole],
      ['email', email || ''],
    ]);
    dispatch({ type: 'SIGN_IN', token, role: normalizedRole, email });
  };

  const signOut = async () => {
    await AsyncStorage.multiRemove(['token', 'role', 'email']);
    dispatch({ type: 'SIGN_OUT' });
  };

  const value = { state, signIn, signOut };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return React.useContext(AuthContext);
}

