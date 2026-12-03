"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type Attendee = {
  id: number;
  registrationNumber: number;
  firstName: string;
  lastName: string;
  email: string;
  checkedInAt: string | null;
};

type Event = {
  id: number;
  name: string;
};

type UserRole = "ADMIN" | "ORGANIZER" | "RECEPTION";

export default function CheckInHistoryPage() {
  const searchParams = useSearchParams();
  const eventIdParam = searchParams.get("eventId");
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<
    "newest" | "oldest" | "name_asc" | "name_desc"
  >("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const ITEMS_PER_PAGE = 10;

  const [userRole, setUserRole] = useState<UserRole | null>(null);

  useEffect(() => {
    async function loadSession() {
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load session");
        }

        const data = await response.json();

        if (data.authenticated && data.user) {
          setUserRole(data.user.role);
        }
      } catch (error) {
        console.error("Failed to load session:", error);
      }
    }

    void loadSession();
  }, []);

  useEffect(() => {
    async function loadEvents() {
      try {
        const response = await fetch("/api/reception/events", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Failed to load events");
        }

        const data: Event[] = await response.json();

        setEvents(data);

        if (data.length > 0) {
          const requestedEventId = Number(eventIdParam);

          const matchingEvent = data.find(
            (event) => event.id === requestedEventId,
          );

          setSelectedEventId(matchingEvent?.id ?? data[0].id);
        } else {
          setLoading(false);
        }
      } catch {
        setError("Unable to load events.");
        setLoading(false);
      }
    }

    void loadEvents();
  }, [eventIdParam]);

  useEffect(() => {
    if (selectedEventId === null) return;

    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setAttendees([]);

      try {
        const response = await fetch(
          `/api/reception/events/${selectedEventId}/attendees`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error("Failed to load attendees");
        }

        const data: Attendee[] = await response.json();

        if (!cancelled) {
          setAttendees(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load check-in history.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const checkInHistory = attendees
    .filter((attendee) => attendee.checkedInAt !== null)
    .sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return (
            new Date(a.checkedInAt!).getTime() -
            new Date(b.checkedInAt!).getTime()
          );

        case "name_asc":
          return `${a.firstName} ${a.lastName}`.localeCompare(
            `${b.firstName} ${b.lastName}`,
          );

        case "name_desc":
          return `${b.firstName} ${b.lastName}`.localeCompare(
            `${a.firstName} ${a.lastName}`,
          );

        default:
          return (
            new Date(b.checkedInAt!).getTime() -
            new Date(a.checkedInAt!).getTime()
          );
      }
    });

  const filteredHistory = checkInHistory.filter((attendee) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    const fullName = `${attendee.firstName} ${attendee.lastName}`.toLowerCase();

    return (
      attendee.firstName.toLowerCase().includes(query) ||
      attendee.lastName.toLowerCase().includes(query) ||
      attendee.email.toLowerCase().includes(query) ||
      fullName.includes(query)
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / ITEMS_PER_PAGE),
  );

  const paginatedHistory = filteredHistory.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  function handleExportCSV() {
    if (checkInHistory.length === 0 || selectedEventId === null) {
      return;
    }
    const headers = [
      "Registration Number",
      "First Name",
      "Last Name",
      "Email",
      "Check-in Time",
    ];

    const escapeCSV = (value: string | number) => {
      const text = String(value);

      // Prevent spreadsheet formula injection.
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;

      return `"${safeText.replace(/"/g, '""')}"`;
    };

    const rows = checkInHistory.map((attendee) => [
      attendee.registrationNumber,
      attendee.firstName,
      attendee.lastName,
      attendee.email,
      attendee.checkedInAt
        ? new Date(attendee.checkedInAt).toLocaleString("en-CA", {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "",
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF", csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `eventflow-checkins-event-${selectedEventId}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  const selectedEvent = events.find((event) => event.id === selectedEventId);

  return (
    <main className="min-h-dvh min-w-0 bg-slate-950 px-4 py-5 text-white md:px-8 md:py-8">
      <div className="mx-auto w-full min-w-0 max-w-[1400px]">
        <Link
          href={
            selectedEventId !== null
              ? `/reception?eventId=${selectedEventId}`
              : "/reception"
          }
          className="inline-flex min-h-11 items-center text-sm font-medium text-blue-400 hover:text-blue-300"
        >
          ← Back to Reception
        </Link>

        <div className="mt-4 sm:mt-8">
          <p className="text-sm font-semibold tracking-widest text-blue-400">
            EVENTFLOW
          </p>

          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Check-in History
          </h1>

          <p className="mt-3 text-slate-400">
            View all attendees who have checked in to an event.
          </p>
        </div>

        <div className="mt-5 min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:mt-8 sm:p-6">
          {userRole === "ADMIN" ? (
            <>
              <label
                htmlFor="history-event-select"
                className="mb-2 block text-sm font-medium text-slate-400"
              >
                Select Event
              </label>

              <select
                id="history-event-select"
                value={selectedEventId ?? ""}
                onChange={(e) => {
                  setSelectedEventId(Number(e.target.value));
                  setSearch("");
                  setCurrentPage(1);
                }}
                disabled={events.length === 0}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500"
              >
                {events.length === 0 ? (
                  <option value="">No events available</option>
                ) : (
                  events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.name}
                    </option>
                  ))
                )}
              </select>
            </>
          ) : (
            <>
              <p className="mb-2 text-sm font-medium text-slate-400">Event</p>

              <h2 className="break-words text-lg font-semibold text-white sm:text-xl">
                {selectedEvent?.name ??
                  (loading ? "Loading event..." : "No event available")}
              </h2>
            </>
          )}
        </div>

        <div className="mt-4 min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:mt-6 sm:p-6">
          <div className="mb-6">
            <label
              htmlFor="history-search"
              className="mb-2 block text-sm font-medium text-slate-400"
            >
              Search Check-in History
            </label>

            <input
              id="history-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by name or email..."
              className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-base text-white outline-none focus:border-blue-500 sm:px-4"
            />
          </div>
          <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <h2 className="text-xl font-semibold">Check-in Records</h2>

            <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
              <label
                htmlFor="history-sort"
                className="whitespace-nowrap text-sm text-slate-400"
              >
                Sort By:
              </label>

              <select
                id="history-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(
                    e.target.value as
                      | "newest"
                      | "oldest"
                      | "name_asc"
                      | "name_desc",
                  );
                  setCurrentPage(1);
                }}
                className="min-h-11 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white outline-none focus:border-blue-500 sm:w-auto sm:px-4 sm:text-sm"
              >
                <option value="newest">Check-in Time (Newest)</option>
                <option value="oldest">Check-in Time (Oldest)</option>
                <option value="name_asc">Attendee (A–Z)</option>
                <option value="name_desc">Attendee (Z–A)</option>
              </select>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3">
              <div className="flex min-h-11 items-center justify-center rounded-lg border border-green-800 bg-green-950/40 px-2 py-2 text-center text-sm font-semibold text-green-400 sm:px-4">
                Total Check-ins: {loading ? "..." : checkInHistory.length}
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={loading || checkInHistory.length === 0}
                className="min-h-11 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
              >
                Export CSV
              </button>
            </div>
          </div>

          {error ? (
            <p className="text-red-400">{error}</p>
          ) : loading ? (
            <p className="text-slate-400">Loading history...</p>
          ) : filteredHistory.length === 0 ? (
            <p className="text-slate-400">
              No check-ins recorded for this event.
            </p>
          ) : (
            <div className="min-w-0">
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400">
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Attendee</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Check-in Time</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedHistory.map((attendee) => (
                      <tr
                        key={attendee.id}
                        className="border-b border-slate-800 last:border-0"
                      >
                        <td className="px-4 py-4 font-medium text-slate-400">
                          {attendee.registrationNumber}
                        </td>
                        <td className="px-4 py-4 font-medium">
                          {attendee.firstName} {attendee.lastName}
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {attendee.email}
                        </td>

                        <td className="px-4 py-4 text-green-400">
                          {attendee.checkedInAt
                            ? new Date(attendee.checkedInAt).toLocaleString(
                                "en-CA",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                },
                              )
                            : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CHECK-IN CARDS */}
              <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
                {paginatedHistory.map((attendee) => (
                  <article
                    key={attendee.id}
                    className="min-w-0 rounded-xl border border-slate-700 bg-slate-950 p-4"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words font-semibold text-white">
                        {attendee.firstName} {attendee.lastName}
                      </h3>

                      <span className="shrink-0 rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-slate-400">
                        #{attendee.registrationNumber}
                      </span>
                    </div>

                    <p className="break-all text-sm text-slate-400">
                      {attendee.email}
                    </p>

                    <div className="mt-4 border-t border-slate-800 pt-3">
                      <p className="mb-1 text-xs text-slate-500">
                        Check-in Time
                      </p>

                      <p className="text-sm font-medium text-green-400">
                        {attendee.checkedInAt
                          ? new Date(attendee.checkedInAt).toLocaleString(
                              "en-CA",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                              },
                            )
                          : ""}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {filteredHistory.length > ITEMS_PER_PAGE && (
                <div className="mt-5 flex flex-col items-center gap-3 border-t border-slate-700 pt-4 sm:mt-6 sm:flex-row sm:justify-between sm:gap-4 sm:pt-5">
                  <p className="text-sm text-slate-400">
                    Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                    {Math.min(
                      currentPage * ITEMS_PER_PAGE,
                      filteredHistory.length,
                    )}{" "}
                    of {filteredHistory.length} records
                  </p>

                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage === 1}
                      className="min-h-11 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
                    >
                      Previous
                    </button>

                    <span className="text-sm text-slate-400">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) => Math.min(totalPages, page + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="min-h-11 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
