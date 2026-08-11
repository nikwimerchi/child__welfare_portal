/* src/hooks/AuthContext.tsx */
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../utils/supabaseClient';

interface AuthContextType {
    user: any | null;
    role: string | null;
    profile: any | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<any | null>(null);
    const [role, setRole] = useState<string | null>(null);
    const [profile, setProfile] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchUserRoleAndProfile = async (userId: string) => {
        console.log("Auth: Fetching role and profile for UID:", userId);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .maybeSingle();

            if (error) {
                console.error("Auth: Supabase query error:", error.message);
                throw error;
            }

            if (data) {
                console.log("Auth: Role assigned:", data.role);
                setRole(data.role);
                setProfile(data);
            } else {
                console.warn("Auth: No profile found.");
                setRole(null);
                setProfile(null);
            }
        } catch (err: any) {
            console.error("Auth: Error in fetchUserRoleAndProfile:", err.message);
            setRole(null);
            setProfile(null);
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
                await fetchUserRoleAndProfile(session.user.id);
            } else if (isMounted) {
                setLoading(false);
            }
        };

        initializeAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (session && isMounted) {
                    setUser(session.user);
                    await fetchUserRoleAndProfile(session.user.id);
                } else if (isMounted) {
                    setUser(null);
                    setRole(null);
                    setProfile(null);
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
        try {
            setLoading(true);
            await supabase.auth.signOut();
            setUser(null);
            setRole(null);
            setProfile(null);
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthContext.Provider value={{ user, role, profile, loading, signOut }}>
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