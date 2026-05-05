import { createContext, useContext, useEffect, useState } from "react";
import { User, onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "@/src/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAdmin: boolean;
  showLoginReminder: boolean;
  dismissLoginReminder: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  showLoginReminder: false,
  dismissLoginReminder: () => {},
});

const INACTIVITY_TIMEOUT = 60 * 60 * 1000; // 1 hour in milliseconds

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLoginReminder, setShowLoginReminder] = useState(false);
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);
  const [inactivityTimer, setInactivityTimer] = useState<NodeJS.Timeout | null>(null);

  // Handle user inactivity and auto-logout
  useEffect(() => {
    if (!user) {
      // Clear timer if no user is logged in
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
        setInactivityTimer(null);
      }
      return;
    }

    // Function to reset the inactivity timer
    const resetInactivityTimer = () => {
      // Clear existing timer
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }

      // Set new timer for 1 hour
      const newTimer = setTimeout(() => {
        console.log("User inactive for 1 hour, logging out...");
        signOut(auth).catch(err => console.error("Logout error:", err));
      }, INACTIVITY_TIMEOUT);

      setInactivityTimer(newTimer);
    };

    // Set up event listeners for user activity
    const handleActivity = () => {
      resetInactivityTimer();
    };

    // Listen for various user interactions
    window.addEventListener('click', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);

    // Initialize the timer on mount
    resetInactivityTimer();

    // Cleanup
    return () => {
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
      }
    };
  }, [user]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Bootstrap specific user as admin in UI and DB
          if (user.email === "nothandosphe04@gmail.com") {
            if (data.role !== "admin") {
              await updateDoc(docRef, { role: "admin" });
              data.role = "admin";
            }
          }
          setProfile(data);

          // Show reminder modal for farmers on login (but not for admin)
          // Check if this is a new user login (userId changed from previous)
          if (data.role === 'farmer' && user.uid !== previousUserId) {
            setShowLoginReminder(true);
          }
          setPreviousUserId(user.uid);
        }
      } else {
        setProfile(null);
        setShowLoginReminder(false);
        setPreviousUserId(null);
      }
      setLoading(false);
    });
  }, [previousUserId]);

  const dismissLoginReminder = () => {
    setShowLoginReminder(false);
  };

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === 'admin',
    showLoginReminder,
    dismissLoginReminder,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
