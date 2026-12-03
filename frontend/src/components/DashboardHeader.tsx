"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

type Props = {
  role: "ADMIN" | "ORGANIZER";
  username: string;
};

export default function DashboardHeader({ role, username }: Props) {
  const pathname = usePathname();

  const basePath = role === "ADMIN" ? "/admin" : "/organizer";

  const isEventDetails = new RegExp(`^${basePath}/events/[^/]+/?$`).test(
    pathname,
  );

  const links =
    role === "ADMIN"
      ? [
          { label: "Events", href: "/admin" },
          { label: "Users Management", href: "/admin/users" },
        ]
      : [];

  return (
    <header className="border-b border-slate-800 bg-slate-950">
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 md:px-8 md:py-4">
        <Link
          href={basePath}
          className="shrink-0 text-sm font-bold tracking-widest text-blue-400"
        >
          EVENTFLOW
        </Link>

        <div className="order-3 w-full min-w-0 md:order-none md:w-auto md:flex-1">
          {isEventDetails ? (
            <Link
              href={basePath}
              className="inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white md:px-4"
            >
              ← Back to Events
            </Link>
          ) : role === "ADMIN" ? (
            <nav
              aria-label="Admin navigation"
              className="flex items-center gap-2"
            >
              {links.map((link) => {
                const isActive =
                  link.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === link.href ||
                      pathname.startsWith(`${link.href}/`);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 py-2 text-center text-sm font-medium transition-colors md:flex-none md:px-4 ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <div className="flex min-w-0 items-center gap-2">
            <span
              title={username}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-sm font-semibold text-blue-400"
            >
              {username.charAt(0).toUpperCase()}
            </span>

            <span className="hidden max-w-[160px] truncate text-sm font-medium text-slate-300 sm:block">
              {username}
            </span>
          </div>

          <div className="shrink-0">
            <LogoutButton />
          </div>
        </div>
      </div>
    </header>
  );
}
