import { createContext, useContext } from "react";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoaded: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: (mode?: "signin" | "signup" | "forgot" | "reset") => void;
  closeAuthModal: () => void;
  authMode: "signin" | "signup" | "forgot" | "reset";
  signOut: (redirectTo?: string) => Promise<void>;
  signInWithOAuth: (provider: "google" | "github") => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
