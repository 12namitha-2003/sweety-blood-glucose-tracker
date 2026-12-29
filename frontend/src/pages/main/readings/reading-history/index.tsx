import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPenToSquare,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/utils/auth";

interface Reading {
  id: number;
  reading_date: string;
  time_slot: string;
  glucose_value: number;
  created_at?: string;
  updated_at?: string;
}

const timeSlots = [
  { value: "morning", label: "Morning (Fasting)" },
  { value: "after_breakfast", label: "After Breakfast" },
  { value: "after_lunch", label: "After Lunch" },
  { value: "after_dinner", label: "After Dinner" },
];

function getISTDate(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function getDateValue(date: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  return getISTDate(new Date(date));
}

function getSlotLabel(slot: string) {
  return timeSlots.find((item) => item.value === slot)?.label || slot;
}

export default function ReadingHistoryPage() {
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReadings, setTotalReadings] = useState(0);

  const [selectedReading, setSelectedReading] =
    useState<Reading | null>(null);

  const [editingReading, setEditingReading] =
    useState<Reading | null>(null);

  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("morning");
  const [editValue, setEditValue] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Fetch readings with pagination
  const loadReadings = async (pageNumber = 1) => {
    try {
      setLoading(true);
      setError("");

      let requestedPage = Math.max(1, pageNumber);

      let data = await apiRequest(
        `/api/readings?page=${requestedPage}`
      );

      // If the requested page no longer exists,
      // load the last available page.
      if (data.totalPages > 0 && requestedPage > data.totalPages) {
        requestedPage = data.totalPages;

        data = await apiRequest(
          `/api/readings?page=${requestedPage}`
        );
      }

      setReadings(data.readings || []);
      setCurrentPage(data.totalPages === 0 ? 1 : data.currentPage);
      setTotalPages(Math.max(1, data.totalPages || 1));
      setTotalReadings(data.count || 0);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load glucose readings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReadings();
  }, []);

  // Open view popup
  const handleView = (reading: Reading) => {
    setSelectedReading(reading);
  };

  // Open edit popup
  const handleEdit = (reading: Reading) => {
    setEditingReading(reading);
    setEditDate(getDateValue(reading.reading_date));
    setEditSlot(reading.time_slot);
    setEditValue(String(reading.glucose_value));
    setFormError("");
  };

  // Update reading
  const handleUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setFormError("");

    if (!editDate || !editSlot || !editValue.trim()) {
      setFormError("Please fill in all the fields.");
      return;
    }

    if (editDate > getISTDate()) {
      setFormError("Date cannot be in the future.");
      return;
    }

    const value = Number(editValue);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      setFormError("Value must be between 40 and 600 mg/dl.");
      return;
    }

    if (!editingReading) return;

    try {
      setSaving(true);

      await apiRequest(`/api/readings/${editingReading.id}`, {
        method: "PUT",
        body: JSON.stringify({
          reading_date: editDate,
          time_slot: editSlot,
          glucose_value: value,
        }),
      });

      setEditingReading(null);

      await loadReadings(currentPage);

    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to update reading."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete reading
  const handleDelete = async (reading: Reading) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this glucose reading?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await apiRequest(`/api/readings/${reading.id}`, {
        method: "DELETE",
      });

      await loadReadings(currentPage);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete reading."
      );
    }
  };

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
            Reading History
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View and manage your glucose readings.
          </p>
        </div>

        <a
          href="/readings/add"
          className="rounded-lg bg-brand-500 px-5 py-3 text-sm font-medium text-white hover:bg-brand-600"
        >
          + Add Reading
        </a>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20">
          {error}
        </div>
      )}

      {/* Reading history table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px]">

            <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-600 dark:text-gray-300">
                  Date
                </th>

                <th className="px-6 py-4 text-left text-sm font-medium text-gray-600 dark:text-gray-300">
                  Time Slot
                </th>

                <th className="px-6 py-4 text-left text-sm font-medium text-gray-600 dark:text-gray-300">
                  Glucose Value
                </th>

                <th className="px-6 py-4 text-center text-sm font-medium text-gray-600 dark:text-gray-300">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">

              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-sm text-gray-500"
                  >
                    Loading readings...
                  </td>
                </tr>
              ) : readings.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-10 text-center text-sm text-gray-500"
                  >
                    No glucose readings found. Add your first reading!
                  </td>
                </tr>
              ) : (
                readings.map((reading) => (
                  <tr key={reading.id}>

                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {getDateValue(reading.reading_date)}
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                      {getSlotLabel(reading.time_slot)}
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-gray-800 dark:text-white">
                      {reading.glucose_value} mg/dL
                    </td>

                    {/* Action buttons */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-5">

                        {/* View */}
                        <button
                          type="button"
                          onClick={() => handleView(reading)}
                          title="View reading"
                          aria-label="View reading"
                          className="text-gray-500 transition-colors hover:text-gray-800 dark:hover:text-white"
                        >
                          <FontAwesomeIcon
                            icon={faEye}
                            className="text-lg"
                          />
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => handleEdit(reading)}
                          title="Edit reading"
                          aria-label="Edit reading"
                          className="text-blue-500 transition-colors hover:text-blue-700"
                        >
                          <FontAwesomeIcon
                            icon={faPenToSquare}
                            className="text-lg"
                          />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDelete(reading)}
                          title="Delete reading"
                          aria-label="Delete reading"
                          className="text-red-500 transition-colors hover:text-red-700"
                        >
                          <FontAwesomeIcon
                            icon={faTrash}
                            className="text-lg"
                          />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination controls */}
      {!loading && totalReadings > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-white/[0.03]">

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing {readings.length} readings on page{" "}
            {currentPage} of {totalPages}
            {" "}({totalReadings} total readings)
          </p>

          <div className="flex items-center gap-3">

            {/* Previous button */}
            <button
              type="button"
              onClick={() => loadReadings(currentPage - 1)}
              disabled={loading || currentPage <= 1}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Previous
            </button>

            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {currentPage} / {totalPages}
            </span>

            {/* Next button */}
            <button
              type="button"
              onClick={() => loadReadings(currentPage + 1)}
              disabled={loading || currentPage >= totalPages}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Next
            </button>

          </div>
        </div>
      )}

      {/* View reading popup */}
      {selectedReading && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                Reading Details
              </h2>

              <button
                type="button"
                onClick={() => setSelectedReading(null)}
                className="text-gray-500 hover:text-gray-800 dark:hover:text-white"
                aria-label="Close"
              >
                <FontAwesomeIcon
                  icon={faXmark}
                  className="text-xl"
                />
              </button>
            </div>

            <div className="space-y-4">

              <div>
                <p className="text-sm text-gray-500">
                  Reading Date
                </p>

                <p className="mt-1 font-medium text-gray-800 dark:text-white">
                  {getDateValue(selectedReading.reading_date)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Time Slot
                </p>

                <p className="mt-1 font-medium text-gray-800 dark:text-white">
                  {getSlotLabel(selectedReading.time_slot)}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Glucose Value
                </p>

                <p className="mt-1 text-2xl font-semibold text-gray-800 dark:text-white">
                  {selectedReading.glucose_value} mg/dL
                </p>
              </div>

            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReading(null)}
                className="rounded-lg bg-brand-500 px-5 py-3 text-sm font-medium text-white hover:bg-brand-600"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Edit reading popup */}
      {editingReading && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 p-4">

          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900">

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                Edit Glucose Reading
              </h2>

              <button
                type="button"
                onClick={() => setEditingReading(null)}
                className="text-gray-500 hover:text-gray-800 dark:hover:text-white"
                aria-label="Close"
              >
                <FontAwesomeIcon
                  icon={faXmark}
                  className="text-xl"
                />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Reading Date
                </label>

                <input
                  type="date"
                  value={editDate}
                  max={getISTDate()}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Time Slot
                </label>

                <select
                  value={editSlot}
                  onChange={(e) => setEditSlot(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  required
                >
                  {timeSlots.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Glucose Value (mg/dL)
                </label>

                <input
                  type="number"
                  min="40"
                  max="600"
                  step="1"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  placeholder="Enter glucose value"
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  required
                />
              </div>

              {formError && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">

                <button
                  type="button"
                  onClick={() => setEditingReading(null)}
                  className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-500 px-5 py-3 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Updating..." : "Save Changes"}
                </button>

              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}