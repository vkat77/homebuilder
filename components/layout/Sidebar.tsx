"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  Layers,
  DollarSign,
  Receipt,
  FileText,
  ChevronLeft,
  HardHat,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  projectId?: string;
}

export default function Sidebar({ projectId }: SidebarProps) {
  const pathname = usePathname();

  const globalNav = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  ];

  const projectNav = projectId
    ? [
        { href: `/projects/${projectId}/overview`, icon: Home, label: "Overview" },
        { href: `/projects/${projectId}/phases`, icon: Layers, label: "Phases & Tasks" },
        { href: `/projects/${projectId}/budget`, icon: DollarSign, label: "Budget" },
        { href: `/projects/${projectId}/expenses`, icon: Receipt, label: "Expenses" },
        { href: `/projects/${projectId}/plans`, icon: FileText, label: "Plans & Docs" },
      ]
    : [];

  return (
    <aside className="w-56 shrink-0 border-r bg-muted/30 min-h-screen flex flex-col">
      <div className="px-4 py-5 border-b">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-lg">
          <HardHat className="h-5 w-5 text-orange-500" />
          HomeBuilder
        </Link>
      </div>

      <nav className="p-3 flex flex-col gap-1">
        {globalNav.map(({ href, icon: Icon, label }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
              pathname === href
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}

        {projectNav.length > 0 && (
          <>
            <div className="mt-4 mb-1 px-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Project
            </div>
            {projectNav.map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors",
                  pathname.startsWith(href)
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </>
        )}
      </nav>

      {projectId && (
        <div className="mt-auto p-3 border-t">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            All Projects
          </Link>
        </div>
      )}
    </aside>
  );
}
