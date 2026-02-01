import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface Profile {
  id: string;
  user_id: string;
  clinic_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
}

interface UserRole {
  id: string;
  user_id: string;
  clinic_id: string;
  role: 'system_admin' | 'clinic_admin' | 'professional' | 'receptionist';
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: UserRole[];
  isLoading: boolean;
  isSystemAdmin: boolean;
  isClinicAdmin: boolean;
  isProfessional: boolean;
  isPending: boolean;
  clinicId: string | null;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, clinicName: string, cnpj: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isSystemAdmin = roles.some(r => r.role === 'system_admin');
  const isClinicAdmin = roles.some(r => r.role === 'clinic_admin');
  const isProfessional = roles.some(r => r.role === 'professional' || r.role === 'clinic_admin');
  const isPending = roles.length === 0 && !!profile;
  const clinicId = profile?.clinic_id || null;

  const fetchUserData = async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (profileData) {
        setProfile(profileData as Profile);
      }

      // Fetch roles
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', userId);
      
      if (rolesData) {
        setRoles(rolesData as UserRole[]);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const refreshUserData = async () => {
    if (user) {
      await fetchUserData(user.id);
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Fetch profile and roles
          setTimeout(async () => {
            await fetchUserData(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setRoles([]);
        }
        setIsLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, clinicName: string, cnpj: string) => {
    try {
      // 1. Sign up the user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (authError) {
        return { error: authError };
      }

      if (!authData.user) {
        return { error: new Error('Erro ao criar usuário') };
      }

      // 2. Create the clinic with CNPJ
      const { data: clinicData, error: clinicError } = await supabase
        .from('clinics')
        .insert({ name: clinicName, cnpj })
        .select()
        .single();

      if (clinicError) {
        return { error: clinicError };
      }

      // 3. Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          user_id: authData.user.id,
          clinic_id: clinicData.id,
          full_name: fullName,
          email,
        });

      if (profileError) {
        return { error: profileError };
      }

      // 4. Create professional record (every user who registers becomes a professional)
      const { error: professionalError } = await supabase
        .from('professionals')
        .insert({
          user_id: authData.user.id,
          clinic_id: clinicData.id,
          name: fullName,
          email,
          status: 'active', // The first user is active
        });

      if (professionalError) {
        return { error: professionalError };
      }

      // 5. Assign clinic_admin role (person who creates the clinic is the admin)
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: authData.user.id,
          clinic_id: clinicData.id,
          role: 'clinic_admin',
        });

      if (roleError) {
        return { error: roleError };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setRoles([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        roles,
        isLoading,
        isSystemAdmin,
        isClinicAdmin,
        isProfessional,
        isPending,
        clinicId,
        signIn,
        signUp,
        signOut,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
