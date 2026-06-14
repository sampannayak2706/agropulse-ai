import React, { useState, useEffect, createContext, useContext } from 'react';
import { auth, db } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInAnonymously,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from './lib/firestoreUtils';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import { Loader2 } from 'lucide-react';
import { Language, translations } from './lib/translations';

interface AuthContextType {
  user: FirebaseUser | null;
  profile: any | null;
  loading: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations['en']) => string;
  login: () => Promise<void>;
  demoLogin: () => void;
  localFarmerLogin: (farmer: any) => void;
  anonymousLogin: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

const LOCAL_GUEST_PROFILE = {
  uid: "local-farmer-guest-id",
  name: "Local Farmer (Guest)",
  email: "guest@example.com",
  role: "farmer",
  createdAt: new Date().toISOString()
};

const LOCAL_GUEST_USER = {
  uid: "local-farmer-guest-id",
  displayName: "Local Farmer (Guest)",
  email: "guest@example.com",
  emailVerified: true,
  isAnonymous: true,
} as any;

export default function App() {
  const [isGuestMode, setIsGuestMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('is_local_guest') === 'true';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [language, setLanguage] = useState<Language>('en');
  const [localFarmer, setLocalFarmer] = useState<any | null>(() => {
    try {
      const active = localStorage.getItem('active_local_farmer_profile');
      return active ? JSON.parse(active) : null;
    } catch {
      return null;
    }
  });

  const activeUser = isGuestMode 
    ? (localFarmer 
        ? { uid: localFarmer.uid, displayName: localFarmer.name, email: localFarmer.email, emailVerified: true, isAnonymous: true } as any
        : LOCAL_GUEST_USER)
    : user;

  const activeProfile = isGuestMode 
    ? (localFarmer 
        ? { uid: localFarmer.uid, name: localFarmer.name, email: localFarmer.email, age: localFarmer.age, role: 'farmer', createdAt: localFarmer.createdAt } 
        : LOCAL_GUEST_PROFILE)
    : profile;

  const t = (key: keyof typeof translations['en']): string => {
    return translations[language][key] || translations['en'][key];
  };

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    // Safety timer: For local Safari or offline runs where firebase iframe authorization hangs or is blocked,
    // do not keep the user on a blank screen with a loading spinner. If it takes >1.2 seconds,
    // safely switch loading to false so they can interact with the app.
    const safetyTimer = setTimeout(() => {
      setLoading((current) => {
        if (current) {
          console.warn("Auth initialization safety timer active. Enabling user interface access.");
          return false;
        }
        return current;
      });
    }, 1200);

    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, '_connection_test_', 'ping'));
      } catch (error: any) {
        // Safe check
      }
    };
    testConnection();

    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(auth, async (currUser) => {
        if (currUser) {
          // If a real Firebase user has authenticated successfully,
          // automatically turn off guest mode and persist real user
          setIsGuestMode(false);
          localStorage.setItem('is_local_guest', 'false');
          setUser(currUser);

          const docRef = doc(db, 'users', currUser.uid);
          try {
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
              setProfile(docSnap.data());
            } else {
              const newProfile = {
                uid: currUser.uid,
                name: currUser.displayName || 'Farmer',
                email: currUser.email,
                role: 'farmer',
                createdAt: serverTimestamp(),
              };
              await setDoc(docRef, newProfile);
              setProfile(newProfile);
            }
          } catch (error) {
            try {
              const docSnap = await getDocFromServer(docRef);
              if (docSnap.exists()) {
                setProfile(docSnap.data());
              }
            } catch (serverError) {
              console.warn("Fallback to simulated local profile because remote user snap couldn't be loaded.");
              setProfile({
                uid: currUser.uid,
                name: currUser.displayName || 'Farmer',
                email: currUser.email,
                role: 'farmer',
                createdAt: new Date().toISOString(),
              });
            }
          }
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
        clearTimeout(safetyTimer);
      }, (err) => {
        console.warn("Auth initialization event failed:", err);
        setLoading(false);
        clearTimeout(safetyTimer);
      });
    } catch (e) {
      console.error("Auth state listener setup failed:", e);
      setLoading(false);
      clearTimeout(safetyTimer);
    }

    return () => {
      unsubscribe();
      clearTimeout(safetyTimer);
    };
  }, []);

  const demoLogin = () => {
    console.log("Direct Demo/Guest Login selected.");
    localStorage.setItem('is_local_guest', 'true');
    localStorage.removeItem('active_local_farmer_profile');
    setLocalFarmer(null);
    setIsGuestMode(true);
    setProfile(LOCAL_GUEST_PROFILE);
    setUser(LOCAL_GUEST_USER);
  };

  const localFarmerLogin = (farmer: any) => {
    console.log("Local Farmer profile Login selected:", farmer.name);
    localStorage.setItem('is_local_guest', 'true');
    localStorage.setItem('active_local_farmer_profile', JSON.stringify(farmer));
    setLocalFarmer(farmer);
    setIsGuestMode(true);
  };

  const login = async () => {
    const hostname = window.location.hostname || '';
    const isLocalEnvironment = 
      hostname === 'localhost' || 
      hostname === '127.0.0.1' || 
      hostname === '0.0.0.0' ||
      hostname.endsWith('.local') ||
      hostname.includes('.gitpod.io') ||
      hostname.includes('.github.dev') ||
      hostname.includes('aistudio-preview') ||
      hostname.includes('web-') ||
      // Private network IP ranges (e.g. 192.168.x.x, 10.x.x.x, 172.16.x.x to 172.31.x.x)
      /^192\.168\./.test(hostname) ||
      /^10\./.test(hostname) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname) ||
      !hostname;

    if (isLocalEnvironment) {
      console.log("Local/Sandbox hostname detected. Instantly signing in with simulated Local Farmer Guest profile.");
      demoLogin();
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      // Handle the case where GoogleAuth or Firebase rejects because the domain is unauthorized (auth/unauthorized-domain).
      // If so, the promise rejects immediately and we log them in instantly as guest.
      const signInPromise = signInWithPopup(auth, provider);
      
      // Inline catch handler immediately mounted to satisfy browser promise rejection tracking
      signInPromise.catch((e) => {
        console.warn("Firebase Auth promise background rejection absorbed:", e.message || e);
      });
      
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("POPUP_BLOCKED_OR_TIMEOUT")), 2200)
      );

      // Race sign-in against pop-up timeout
      await Promise.race([signInPromise, timeoutPromise]);
      setIsGuestMode(false);
      localStorage.setItem('is_local_guest', 'false');
    } catch (error: any) {
      console.warn("Sign-In failed, timed out, or blocked by unauthorized-domain. Activating simulated Local Farmer Guest profile.", error);
      // Fail-safe activate Local Guest profile instantly!
      demoLogin();
    }
  };

  const anonymousLogin = async () => {
    try {
      await signInAnonymously(auth);
      setIsGuestMode(false);
      localStorage.setItem('is_local_guest', 'false');
    } catch (error: any) {
      console.warn("Anonymous Sign-In failed or was disabled. Activating simulated Local Farmer Trial profile.", error);
      demoLogin();
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Sign-out failed, clearing local app state:", e);
    }
    localStorage.setItem('is_local_guest', 'false');
    localStorage.removeItem('active_local_farmer_profile');
    setLocalFarmer(null);
    setIsGuestMode(false);
    setUser(null);
    setProfile(null);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-emerald-50">
        <Loader2 className="w-12 h-12 text-emerald-600 animate-spin" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user: activeUser, profile: activeProfile, loading, theme, setTheme, language, setLanguage, t, login, demoLogin, localFarmerLogin, anonymousLogin, logout }}>
      <div className="min-h-screen bg-brand-bg font-sans">
        {activeUser ? <Dashboard /> : <LandingPage />}
      </div>
    </AuthContext.Provider>
  );
}
