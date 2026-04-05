import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';

interface AuthContextType {
  user: any | null;
  role: string | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserRole = async (userId: string) => {
    console.log("Auth: Fetching role for UID:", userId);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error("Auth: Supabase query error:", error.message);
        throw error;
      }

      if (!data) {
        console.warn("Auth: No profile row found for this UID. Ensure profiles table has a matching ID.");
      }

      console.log("Auth: Role assigned:", data?.role || 'none');
      setRole(data?.role || null);
    } catch (err: any) {
      console.error("Auth: Error in fetchUserRole:", err.message);
      setRole(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();

      if (session && isMounted) {
        setUser(session.user);
        await fetchUserRole(session.user.id);
      } else if (isMounted) {
        console.log("Auth: No active session found.");
        setLoading(false);
      }
    };

    initializeAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log("Auth Event Triggered:", event);
        if (session && isMounted) {
          setUser(session.user);
          await fetchUserRole(session.user.id);
        } else if (isMounted) {
          setUser(null);
          setRole(null);
          setLoading(false);
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};