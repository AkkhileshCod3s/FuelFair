"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gauge, TableProperties, History as HistoryIcon, Users, Cloud, Wifi } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { isSupabaseConfigured } from "../lib/supabase";

export function Navigation() {
  const pathname = usePathname();
  const supabaseActive = isSupabaseConfigured();

  const navItems = [
    { label: "Today", href: "/", icon: Gauge },
    { label: "Weekly", href: "/weekly", icon: TableProperties },
    { label: "History", href: "/history", icon: HistoryIcon },
    { label: "Members", href: "/members", icon: Users },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border-dim)] bg-[var(--bg-app)]/95 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] flex items-center justify-center text-[var(--accent-amber)] transition-colors group-hover:border-[var(--accent-amber)]">
              <Gauge className="w-4 h-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-heading font-bold text-base tracking-tight text-[var(--text-main)]">
                FUELFAIR
              </span>
              <span className="text-[10px] font-num tracking-wide text-[var(--text-dim)] uppercase">
                Fixed ₹250 / Day
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded text-xs font-heading font-medium tracking-wide transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? "bg-[var(--bg-surface-elevated)] text-[var(--text-main)] border border-[var(--border-strong)]"
                      : "text-[var(--text-dim)] hover:text-[var(--text-main)] hover:bg-[var(--bg-surface)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div
              title={supabaseActive ? "Connected to Supabase Realtime" : "Running in Local Sync mode"}
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-heading font-medium border border-[var(--border-dim)] bg-[var(--bg-surface)] text-[var(--text-dim)]"
            >
              {supabaseActive ? (
                <>
                  <Cloud className="w-3 h-3 text-[var(--accent-teal)]" />
                  <span className="hidden sm:inline">Realtime</span>
                </>
              ) : (
                <>
                  <Wifi className="w-3 h-3 text-[var(--accent-amber)]" />
                  <span className="hidden sm:inline">Local Sync</span>
                </>
              )}
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-dim)] bg-[var(--bg-app)]/95 backdrop-blur-md px-2 py-1 safe-area-pb">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded transition-colors ${
                  isActive
                    ? "text-[var(--accent-amber)] font-semibold"
                    : "text-[var(--text-dim)] hover:text-[var(--text-main)]"
                }`}
              >
                <Icon className={`w-4 h-4 mb-1 ${isActive ? "text-[var(--accent-amber)]" : ""}`} />
                <span className="text-[10px] font-heading uppercase tracking-wider">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
