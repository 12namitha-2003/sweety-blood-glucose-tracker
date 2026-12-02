
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { getToken } from "@/utils/auth";

const API_URL = "http://localhost:5000";
const TIME_ZONE = "Asia/Kolkata";

interface Reading {
  id: number;
  reading_date: string;
  time_slot: string;
  glucose_value: number;
  created_at?: string;
}

interface DailyReport {
  reportType: string;
  date: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  totalReadings: number;
  readings: Reading[];
}

// Get today's date using Indian Standard Time
function getISTDate(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  return `${year}-${month}-${day}`;
}

// Get reading date in IST
function getReadingDate(dateString: string) {
  return getISTDate(new Date(dateString));
}

// Get greeting based on IST

function getISTGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  if (hour < 5) return "Good night!";
  if (hour < 12) return "Good morning!";
  if (hour < 17) return "Good afternoon!";
  if (hour < 24) return "Good evening!";

  return "Hello!";
}


// Format reading time in IST
function formatTime(dateString?: string) {
  if (!dateString) return "--";

  return new Date(dateString).toLocaleTimeString("en-IN", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Format reading date in IST
function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-IN", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
  });
}

// Convert slot names into readable labels
function formatSlot(slot: string) {
  const slots: Record<string, string> = {
    morning: "Morning (fasting)",
    after_breakfast: "After breakfast",
    after_lunch: "After lunch",
    after_dinner: "After dinner",
  };

  return slots[slot] || slot;
}

export default function SweetyDashboard() {
  const navigate = useNavigate();

  const [report, setReport] = useState<DailyReport | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Current date and greeting based on IST
  const today = new Date();
  const todayString = getISTDate(today);
  const greeting = getISTGreeting();

  const formattedToday = today.toLocaleDateString("en-IN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // Fetch dashboard data
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError("");

        const token = getToken();

        if (!token) {
          throw new Error("Please log in to view your dashboard.");
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [reportResponse, readingsResponse] = await Promise.all([
          fetch(
            `${API_URL}/api/reports/daily?date=${todayString}`,
            { headers }
          ),
          fetch(`${API_URL}/api/readings`, { headers }),
        ]);

        const reportData = await reportResponse.json();
        const readingsData = await readingsResponse.json();

        if (!reportResponse.ok) {
          throw new Error(
            reportData.message || "Unable to load daily report."
          );
        }

        if (!readingsResponse.ok) {
          throw new Error(
            readingsData.message || "Unable to load readings."
          );
        }

        setReport(reportData);
        setReadings(readingsData.readings || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [todayString]);

  // Today's readings
  const todaysReadings = useMemo(() => {
    return readings
      .filter(
        (reading) =>
          getReadingDate(reading.reading_date) === todayString
      )
      .sort(
        (a, b) =>
          new Date(a.reading_date).getTime() -
          new Date(b.reading_date).getTime()
      );
  }, [readings, todayString]);

  // Recent readings
  const recentReadings = useMemo(() => {
    return [...readings]
      .sort(
        (a, b) =>
          new Date(b.created_at || b.reading_date).getTime() -
          new Date(a.created_at || a.reading_date).getTime()
      )
      .slice(0, 5);
  }, [readings]);

  // Calculate daily averages for the last 7 days using IST
  const chartData = useMemo(() => {
    const grouped: Record<string, number[]> = {};

    readings.forEach((reading) => {
      const date = getReadingDate(reading.reading_date);

      if (!grouped[date]) {
        grouped[date] = [];
      }

      grouped[date].push(reading.glucose_value);
    });

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(`${todayString}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() - i);

      const dateKey = date.toISOString().slice(0, 10);
      const values = grouped[dateKey] || [];

      if (values.length > 0) {
        const average =
          values.reduce((sum, value) => sum + value, 0) /
          values.length;

        days.push({
          date: dateKey,
          label: date.toLocaleDateString("en-IN", {
            timeZone: "UTC",
            day: "numeric",
            month: "short",
          }),
          average: Number(average.toFixed(1)),
        });
      }
    }

    return days;
  }, [readings, todayString]);

  // Calculate chart scale, Y-axis values and coordinates
  const chartMetrics = useMemo(() => {
    if (chartData.length === 0) return null;

    const values = chartData.map((item) => item.average);

    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);

    const padding = Math.max(10, (rawMax - rawMin) * 0.2);

    const min = Math.max(
      0,
      Math.floor((rawMin - padding) / 10) * 10
    );

    const max = Math.ceil((rawMax + padding) / 10) * 10;
    const range = max - min || 10;

    const points = chartData.map((item, index) => {
      const x =
        chartData.length === 1
          ? 355
          : 70 + (index * 570) / (chartData.length - 1);

      const y = 220 - ((item.average - min) / range) * 180;

      return {
        ...item,
        x,
        y,
      };
    });

    const ticks = Array.from({ length: 5 }, (_, index) => {
      return max - (index * range) / 4;
    });

    return {
      points,
      ticks,
    };
  }, [chartData]);

  // Statistics cards
  const stats = [
    {
      title: "Today's Readings",
      value: `${report?.totalReadings ?? 0} / 4`,
      description: "Readings recorded today",
      icon: "📋",
    },
    {
      title: "Average Glucose",
      value: report?.average?.toFixed(1) ?? "--",
      unit: "mg/dL",
      description: "Today's average",
      icon: "📊",
    },
    {
      title: "Highest Reading",
      value: report?.highest?.toString() ?? "--",
      unit: "mg/dL",
      description: "Today's highest value",
      icon: "↗️",
    },
    {
      title: "Lowest Reading",
      value: report?.lowest?.toString() ?? "--",
      unit: "mg/dL",
      description: "Today's lowest value",
      icon: "↘️",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {greeting}
          </h1>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Here's your blood glucose overview.
          </p>

          <p className="mt-1 text-xs text-gray-400">
            {formattedToday}
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Statistics cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                {stat.title}
              </p>

              <span className="text-2xl">{stat.icon}</span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                {loading ? "..." : stat.value}
              </h2>

              {stat.unit && (
                <span className="text-sm text-gray-500">
                  {stat.unit}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              {stat.description}
            </p>
          </div>
        ))}
      </div>

      {/* Today's readings */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Today's Readings
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Your glucose measurements for today
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            {loading
              ? "Loading..."
              : `${todaysReadings.length} of 4 completed`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="bg-gray-50 dark:bg-white/[0.02]">
              <tr>
                <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                  Time Slot
                </th>

                <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                  Recorded At
                </th>

                <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                  Glucose Value
                </th>

                <th className="px-5 py-3 text-xs font-semibold uppercase text-gray-500">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-sm text-gray-500"
                  >
                    Loading readings...
                  </td>
                </tr>
              ) : todaysReadings.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-sm text-gray-500"
                  >
                    No readings recorded today. Add your first reading!
                  </td>
                </tr>
              ) : (
                todaysReadings.map((reading) => (
                  <tr key={reading.id}>
                    <td className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-white">
                      {formatSlot(reading.time_slot)}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {formatTime(reading.created_at)}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-800 dark:text-white">
                      {reading.glucose_value} mg/dL
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-600 dark:bg-green-500/10 dark:text-green-400">
                        Recorded
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Glucose trend chart */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Glucose Trends
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Daily average glucose readings over the last 7 days.
        </p>

        {loading ? (
          <div className="mt-6 flex min-h-60 items-center justify-center">
            <p className="text-sm text-gray-400">
              Loading chart...
            </p>
          </div>
        ) : !chartMetrics ? (
          <div className="mt-6 flex min-h-60 items-center justify-center rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-sm text-gray-400">
              Add glucose readings to see your trend chart.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <svg
              viewBox="0 0 700 290"
              className="w-full min-w-[550px]"
              role="img"
              aria-label="Daily average glucose trend chart with dates and glucose values"
            >
              {/* Y-axis grid lines and values */}
              {chartMetrics.ticks.map((tick, index) => {
                const y = 40 + index * 45;

                return (
                  <g key={tick}>
                    <line
                      x1="70"
                      y1={y}
                      x2="640"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.15"
                      strokeDasharray="4 4"
                    />

                    <text
                      x="58"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="currentColor"
                    >
                      {Math.round(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Y-axis title */}
              <text
                x="15"
                y="130"
                textAnchor="middle"
                fontSize="12"
                fill="currentColor"
                transform="rotate(-90 15 130)"
              >
                Glucose (mg/dL)
              </text>

              {/* X-axis */}
              <line
                x1="70"
                y1="220"
                x2="640"
                y2="220"
                stroke="currentColor"
                strokeOpacity="0.3"
              />

              {/* Connecting line */}
              {chartMetrics.points.length > 1 && (
                <polyline
                  points={chartMetrics.points
                    .map((point) => `${point.x},${point.y}`)
                    .join(" ")}
                  fill="none"
                  stroke="#465fff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points, glucose values and dates */}
              {chartMetrics.points.map((point) => (
                <g key={point.date}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="5"
                    fill="#465fff"
                    stroke="white"
                    strokeWidth="2"
                  />

                  {/* Value above the point */}
                  <text
                    x={point.x}
                    y={point.y - 13}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="currentColor"
                  >
                    {point.average}
                  </text>

                  {/* Date below the point */}
                  <text
                    x={point.x}
                    y="242"
                    textAnchor="middle"
                    fontSize="12"
                    fill="currentColor"
                  >
                    {point.label}
                  </text>
                </g>
              ))}

              {/* X-axis title */}
              <text
                x="355"
                y="275"
                textAnchor="middle"
                fontSize="12"
                fill="currentColor"
              >
                Date
              </text>
            </svg>

            <p className="mt-2 text-center text-xs text-gray-500">
              Each point represents the average of that day's readings.
            </p>
          </div>
        )}
      </div>

      {/* Recent readings */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Recent Readings
          </h2>

          <button
            onClick={() => navigate("/readings")}
            className="text-sm font-medium text-brand-500 hover:text-brand-600"
          >
            View all
          </button>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Loading recent readings...
          </p>
        ) : recentReadings.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No readings available yet.
          </p>
        ) : (
          <div className="space-y-3">
            {recentReadings.map((reading) => (
              <div
                key={reading.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 dark:border-gray-800"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">
                    {formatSlot(reading.time_slot)}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(reading.reading_date)}
                  </p>
                </div>

                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {reading.glucose_value} mg/dL
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
