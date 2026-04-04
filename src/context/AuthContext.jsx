import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { auth } from "../firebase/config";

// Create context
const AuthContext = createContext();

// Custom hook to use auth anywhere
export function useAuth() {
  return useContext(AuthContext);
}

// Provider component — wrap the whole app with this
export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true); 

  // Sign up new user
  async function signup(email, password, name) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    // Save the display name
    await updateProfile(result.user, { displayName: name });
    return result;
  }

  // Login existing user
  function login(email, password) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  // Logout
  function logout() {
    return signOut(auth);
  }

  // Firebase tells us if user is logged in or not
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe; 
  }, []);

  const value = { currentUser, signup, login, logout };

  // Don't render children until we know auth state
  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
