import { useEffect, useState } from "react";
import type { Session, User as SupaUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
};

export type AuthUser = {
  id: string;
  email: string;
  username: string;
  fullName?: string | null;
  avatarUrl?: string | null;
};

function toAuthUser(u: SupaUser | null | undefined, profile?: Profile | null): AuthUser | null {
  if (!u) return null;
  const email = u.email ?? "";
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  return {
    id: u.id,
    email,
    username:
      profile?.username ||
      (typeof meta.username === "string" ? (meta.username as string) : "") ||
      (typeof meta.full_name === "string" ? (meta.full_name as string) : "") ||
      (typeof meta.name === "string" ? (meta.name as string) : "") ||
      email.split("@")[0] ||
      "User",
    fullName: profile?.full_name ?? (typeof meta.full_name === "string" ? (meta.full_name as string) : null),
    avatarUrl: profile?.avatar_url ?? (typeof meta.avatar_url === "string" ? (meta.avatar_url as string) : null),
  };
}

export function useAuth(): { user: AuthUser | null; loading: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s?.user) {
        // Defer profile fetch to avoid auth deadlocks
        setTimeout(() => {
          supabase
            .from("profiles")
            .select("id, username, full_name, avatar_url")
            .eq("id", s.user.id)
            .maybeSingle()
            .then(({ data }) => setProfile(data ?? null));
        }, 0);
      } else {
        setProfile(null);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session?.user) {
        supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url")
          .eq("id", data.session.user.id)
          .maybeSingle()
          .then(({ data: p }) => setProfile(p ?? null));
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  return { user: toAuthUser(session?.user, profile), loading };
}

export const auth = {
  async logout() {
    await supabase.auth.signOut();
  },
};
