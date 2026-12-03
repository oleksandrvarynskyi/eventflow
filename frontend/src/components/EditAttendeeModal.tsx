"use client";

import { useState, type FormEvent } from "react";

type Attendee = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

type Props = {
  eventId: number;
  attendee: Attendee;
  onClose: () => void;
  onSuccess: () => void;
  role?: "ADMIN" | "ORGANIZER";
};

export default function EditAttendeeModal({
  eventId,
  attendee,
  onClose,
  onSuccess,
  role = "ADMIN",
}: Props) {
  const [firstName, setFirstName] = useState(attendee.firstName);
  const [lastName, setLastName] = useState(attendee.lastName);
  const [email, setEmail] = useState(attendee.email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const apiBase =
        role === "ADMIN" ? "/api/admin/events" : "/api/organizer/events";

      const response = await fetch(
        `${apiBase}/${eventId}/attendees/${attendee.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim(),
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Failed to update attendee.");
      }

      onSuccess();
    } catch {
      setError("Unable to save changes. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-attendee-title"
        className="max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-white shadow-2xl sm:max-h-[90dvh] sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
          <h2 id="edit-attendee-title" className="text-xl font-bold">
            Edit Attendee
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-2xl text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          <div>
            <label
              htmlFor="edit-first-name"
              className="mb-2 block text-sm text-slate-400"
            >
              First Name
            </label>

            <input
              id="edit-first-name"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-base outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="edit-last-name"
              className="mb-2 block text-sm text-slate-400"
            >
              Last Name
            </label>

            <input
              id="edit-last-name"
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-base outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="edit-email"
              className="mb-2 block text-sm text-slate-400"
            >
              Email
            </label>

            <input
              id="edit-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-base outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
