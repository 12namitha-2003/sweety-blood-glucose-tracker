
import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { apiRequest } from "../../../../utils/auth";

const TIME_ZONE = "Asia/Kolkata";

function getISTDateString() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function AddReadingPage() {
  const [date, setDate] = useState<Date>(() => {
    const [year, month, day] = getISTDateString().split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  });

  const [timeSlot, setTimeSlot] = useState("");
  const [glucoseValue, setGlucoseValue] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const today = (() => {
    const [year, month, day] = getISTDateString().split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  })();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!timeSlot) {
      setError("Please select a time slot.");
      return;
    }

    if (!glucoseValue.trim()) {
      setError("Please enter a glucose value.");
      return;
    }

    const value = Number(glucoseValue);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      setError("Value must be between 40 and 600 mg/dl.");
      return;
    }

    const selectedDate = formatDate(date);

    if (selectedDate > getISTDateString()) {
      setError("Date cannot be in the future.");
      return;
    }

    try {
      setLoading(true);

      await apiRequest("/api/readings", {
        method: "POST",
        body: JSON.stringify({
          reading_date: selectedDate,
          time_slot: timeSlot,
          glucose_value: value,
        }),
      });

      setMessage("Glucose reading added successfully!");
      setTimeSlot("");
      setGlucoseValue("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save reading."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
          Add Glucose Reading
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Record your daily blood glucose level.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="relative">
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Date
            </label>

            <button
              type="button"
              onClick={() => setShowCalendar(!showCalendar)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-left dark:border-gray-700 dark:bg-gray-900"
            >
              {formatDate(date)}
            </button>

            {showCalendar && (
              <div className="absolute z-50 mt-2 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-900">
                <DayPicker
                  mode="single"
                  selected={date}
                  onSelect={(selectedDate) => {
                    if (selectedDate) {
                      setDate(selectedDate);
                      setShowCalendar(false);
                    }
                  }}
                  disabled={{ after: today }}
                  showOutsideDays
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Time Slot
            </label>

            <select
              value={timeSlot}
              onChange={(event) => setTimeSlot(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="">Select a time slot</option>
              <option value="morning">Morning (Fasting)</option>
              <option value="after_breakfast">After Breakfast</option>
              <option value="after_lunch">After Lunch</option>
              <option value="after_dinner">After Dinner</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Glucose Value (mg/dL)
            </label>

            <input
              type="number"
              value={glucoseValue}
              onChange={(event) => setGlucoseValue(event.target.value)}
              placeholder="Enter glucose value"
              min="40"
              max="600"
              step="1"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-700 dark:bg-gray-900"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          {message && (
            <p className="text-sm text-green-600">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-brand-500 px-5 py-3 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Reading"}
          </button>
        </form>
      </div>
    </div>
  );
}
