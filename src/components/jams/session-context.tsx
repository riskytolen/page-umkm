"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AdminProfile } from "@/lib/auth/permissions";

const SessionContext = createContext<AdminProfile | null>(null);

export function SessionProvider({
  profile,
  children,
}: {
  profile: AdminProfile;
  children: ReactNode;
}) {
  return <SessionContext value={profile}>{children}</SessionContext>;
}

export function useSessionProfile() {
  const profile = useContext(SessionContext);
  if (!profile) {
    throw new Error("useSessionProfile harus dipakai di dalam SessionProvider.");
  }
  return profile;
}
