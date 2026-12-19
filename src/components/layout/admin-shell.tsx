"use client";

import {
  BookOpenIcon,
  ClipboardListIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MapPinIcon,
  MenuIcon,
  ScrollTextIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { hasPermission, ROLE_LABELS, type Permission } from "@/config/roles";
import type { AdminRole } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/auth/actions";

const NAV: { href: string; label: string; icon: LucideIcon; permission: Permission }[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboardIcon,
    permission: "viewDashboard",
  },
  { href: "/admin/survey", label: "Survey", icon: ClipboardListIcon, permission: "manageSurveys" },
  { href: "/admin/resources", label: "Resources", icon: MapPinIcon, permission: "manageResources" },
  { href: "/admin/admins", label: "Admins", icon: UsersIcon, permission: "manageAdmins" },
  { href: "/admin/logs", label: "Logs", icon: ScrollTextIcon, permission: "viewAuditLog" },
];

type ShellAdmin = { name: string; email: string; role: AdminRole };

export function AdminShell({
  admin,
  bell,
  children,
}: {
  admin: ShellAdmin;
  bell: React.ReactNode;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  // Just hides the links. Pages still check permissions themselves.
  const items = NAV.filter((item) => hasPermission(admin.role, item.permission));

  return (
    <div className="flex min-h-dvh flex-1">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-background px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r bg-sidebar text-sidebar-foreground lg:block">
        <SidebarContent items={items} admin={admin} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-2 backdrop-blur sm:px-4">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 lg:hidden"
                  aria-label="Open menu"
                />
              }
            >
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 bg-sidebar p-0">
              <SheetTitle className="sr-only">Admin menu</SheetTitle>
              <SidebarContent items={items} admin={admin} onNavigate={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="truncate font-semibold lg:hidden">Resource Directory</span>
          <div className="ml-auto flex items-center gap-1">{bell}</div>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-[clamp(1rem,4vw,2rem)] py-[clamp(1rem,3vw,1.5rem)] outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  items,
  admin,
  onNavigate,
}: {
  items: typeof NAV;
  admin: ShellAdmin;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <Link
        href="/admin/dashboard"
        onClick={onNavigate}
        className="flex h-14 shrink-0 items-center gap-2 border-b px-4 font-semibold"
      >
        <BookOpenIcon className="size-5" aria-hidden />
        Resource Directory
      </Link>

      <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map(({ href, label, icon }) => {
          const Icon = icon;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring focus-visible:outline-none",
                active && "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t p-3">
        <div className="min-w-0 px-3 text-sm">
          <p className="truncate font-medium">{admin.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {admin.email} · {ROLE_LABELS[admin.role]}
          </p>
        </div>
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            className="min-h-11 w-full justify-start gap-3 px-3"
          >
            <LogOutIcon aria-hidden />
            Log out
          </Button>
        </form>
      </div>
    </div>
  );
}
