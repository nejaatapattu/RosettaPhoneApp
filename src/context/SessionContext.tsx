import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../services/firebase";
import { contacts } from "../data/contacts";

interface SessionContextValue {
  currentUser: string | null;
  firebaseUser: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const legacyNames = new Set(contacts.map((name) => name.toLowerCase()));

const getUserName = (user: User | null) => {
  if (!user) return null;

  const emailName = user.email?.split("@")[0]?.trim().toLowerCase();
  const display = user.displayName?.trim();
  const displayLower = display?.toLowerCase();

  // Prefer email username to avoid legacy displayName collisions like "Elio".
  if (emailName) {
    if (!displayLower || legacyNames.has(displayLower)) {
      return emailName;
    }
  }

  return display || emailName || null;
};

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsub = () => {};
    const init = async () => {
      try {
        await setPersistence(auth, browserSessionPersistence);
      } catch (error) {
        console.error("Failed to set auth persistence", error);
      }

      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setLoading(false);
      });
    };

    void init();

    return () => unsub();
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (email: string, password: string, displayName: string) => {
    const normalized = displayName.trim().toLowerCase();
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: normalized });
    // Keep client state in sync immediately after profile update.
    setFirebaseUser(auth.currentUser);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = useMemo(
    () => ({
      currentUser: getUserName(firebaseUser),
      firebaseUser,
      loading,
      login,
      register,
      logout,
    }),
    [firebaseUser, loading]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used inside SessionProvider");
  }

  return context;
};
