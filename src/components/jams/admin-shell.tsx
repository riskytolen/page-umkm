"use client";

import { useState, type ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import type { AdminProfile } from "@/lib/auth/permissions";
import { permissionsForRole } from "@/lib/auth/permissions";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useJams } from "./store";
import { SessionProvider } from "./session-context";

export function AdminShell({
  children,
  profile,
  signOut,
}: {
  children: ReactNode;
  profile: AdminProfile;
  signOut: () => Promise<void>;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { orders } = useJams();
  const permissions = permissionsForRole(profile.role);
  const pending = orders.filter(
    (order) => order.status === "Menunggu" || order.status === "Divalidasi",
  ).length;

  return (
    <SessionProvider profile={profile}>
      <div className="mx-auto grid max-w-[1800px] grid-cols-1 gap-[12px] p-2 sm:p-3 min-[850px]:grid-cols-[185px_minmax(0,1fr)] xl:grid-cols-[235px_minmax(0,1fr)] xl:gap-[23px] xl:p-5">
        <Sidebar
          profile={profile}
          permissions={permissions}
          orderCount={pending}
          className="sticky top-3 hidden h-[calc(100dvh-24px)] min-[850px]:flex xl:top-5 xl:h-[calc(100dvh-40px)]"
        />

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="data-[side=left]:w-[260px] data-[side=left]:max-w-[85vw] data-[side=left]:sm:max-w-[260px] border-0 bg-white p-0"
          >
            <SheetTitle className="sr-only">Navigasi admin</SheetTitle>
            <SheetDescription className="sr-only">
              Pilih menu panel admin JAMS Logistics.
            </SheetDescription>
            <Sidebar
              profile={profile}
              permissions={permissions}
              orderCount={pending}
              onNavigate={() => setMobileOpen(false)}
              className="h-full rounded-none px-3 py-5"
            />
          </SheetContent>
        </Sheet>

        <div className="min-w-0">
          <Topbar
            onMenu={() => setMobileOpen(true)}
            profile={profile}
            permissions={permissions}
            onSignOut={signOut}
          />
          {children}
          <footer className="flex justify-between px-0.5 pt-4 pb-1 text-[10px] text-[#a1aaa7]">
            <span>JAMS Logistics © 2026</span>
            <span>Data order · Supabase</span>
          </footer>
        </div>
      </div>
    </SessionProvider>
  );
}
