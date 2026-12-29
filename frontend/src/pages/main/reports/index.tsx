
import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import Chart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { getToken } from "../../../utils/auth";

type ReportType = "daily" | "month-to-date" | "monthly";

type Reading = {
  id: number;
  reading_date: string;
  time_slot: string;
  glucose_value: number;
};

type ReportData = {
  reportType: ReportType;
  date?: string;
  month?: string;
  startDate?: string;
  endDate?: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  totalReadings: number;
  readings?: Reading[];
};

const API_BASE_URL = "http://localhost:5000";

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

// Month dropdown options
const months = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

// Year dropdown options: 2000 to 10 years beyond current year
const currentYear = new Date().getFullYear();

const years = Array.from(
  { length: currentYear + 10 - 2000 + 1 },
  (_, index) => String(2000 + index)
);

const slotNames: Record<string, string> = {
  morning: "Morning",
  after_breakfast: "After Breakfast",
  after_lunch: "After Lunch",
  after_dinner: "After Dinner",
};

// Format PostgreSQL dates in Indian Standard Time
const formatChartDate = (dateString: string) => {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
  }).format(new Date(dateString));
};

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("daily");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [showCalendar, setShowCalendar] = useState(false);

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dateError, setDateError] = useState("");

  const selectedDateString = formatDate(selectedDate);

  // Fetch report whenever report type, date or month changes
  useEffect(() => {
    const controller = new AbortController();

    const fetchReport = async () => {
      try {
        setLoading(true);
        setError("");
        setReportData(null);

        // Do not fetch reports for future dates
        if (
          reportType !== "monthly" &&
          selectedDateString > formatDate(new Date())
        ) {
          setDateError("Date cannot be in the future.");
          setLoading(false);
          return;
        }

        setDateError("");

        const token = getToken();

        if (!token) {
          setError("Please log in to view your reports.");
          return;
        }

        const endpoint =
          reportType === "monthly"
            ? `${API_BASE_URL}/api/reports/monthly?month=${selectedMonth}`
            : `${API_BASE_URL}/api/reports/${reportType}?date=${selectedDateString}`;

        const response = await fetch(endpoint, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch report.");
        }

        setReportData(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchReport();

    return () => controller.abort();
  }, [reportType, selectedDateString, selectedMonth]);

  const reportNames: Record<ReportType, string> = {
    daily: "Daily Report",
    "month-to-date": "Month-to-Date Report",
    monthly: "Monthly Report",
  };

  // Report statistics
  const statistics = [
    {
      title: "Highest Reading",
      value: reportData?.highest ?? "--",
      unit: "mg/dL",
    },
    {
      title: "Lowest Reading",
      value: reportData?.lowest ?? "--",
      unit: "mg/dL",
    },
    {
      title: "Average Reading",
      value: reportData?.average ?? "--",
      unit: "mg/dL",
    },
    {
      title: "Total Readings",
      value: reportData?.totalReadings ?? "--",
      unit: "readings",
    },
  ];

  // Prepare monthly readings for the line chart
  const monthlyReadings = reportData?.readings ?? [];

  const chartCategories = monthlyReadings.map((reading) => {
    const date = formatChartDate(reading.reading_date);
    const slot = slotNames[reading.time_slot] || reading.time_slot;

    return `${date} - ${slot}`;
  });

  const chartSeries = [
    {
      name: "Glucose Level",
      data: monthlyReadings.map((reading) =>
        Number(reading.glucose_value)
      ),
    },
  ];

  const chartOptions: ApexOptions = {
    chart: {
      type: "line",
      height: 350,
      toolbar: {
        show: false,
      },
      zoom: {
        enabled: false,
      },
      fontFamily: "inherit",
    },
    stroke: {
      curve: "smooth",
      width: 3,
    },
    markers: {
      size: 5,
      hover: {
        size: 7,
      },
    },
    dataLabels: {
      enabled: false,
    },
    xaxis: {
      categories: chartCategories,
      labels: {
        rotate: -45,
        rotateAlways: chartCategories.length > 5,
        style: {
          colors: "#6B7280",
          fontSize: "11px",
        },
      },
      title: {
        text: "Date and Time Slot",
      },
    },
    yaxis: {
      title: {
        text: "Glucose (mg/dL)",
      },
      labels: {
        style: {
          colors: "#6B7280",
        },
      },
    },
    grid: {
      borderColor: "#E5E7EB",
    },
    tooltip: {
      y: {
        formatter: (value) => `${value} mg/dL`,
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">
          Glucose Reports
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Analyse your blood glucose readings.
        </p>
      </div>

      {/* Report filters */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <div
          className={`grid grid-cols-1 gap-5 ${
            reportType === "monthly"
              ? "sm:grid-cols-3"
              : "sm:grid-cols-2"
          }`}
        >
          {/* Report type */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Report Type
            </label>

            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value as ReportType);
                setShowCalendar(false);
                setDateError("");
              }}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="daily">Daily</option>
              <option value="month-to-date">Month-to-Date</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          {/* Monthly month and year dropdowns */}
          {reportType === "monthly" ? (
            <>
              {/* Month dropdown */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Select Month
                </label>

                <select
                  value={selectedMonth.split("-")[1]}
                  onChange={(e) => {
                    const year = selectedMonth.split("-")[0];
                    setSelectedMonth(`${year}-${e.target.value}`);
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {months.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year dropdown */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Select Year
                </label>

                <select
                  value={selectedMonth.split("-")[0]}
                  onChange={(e) => {
                    const month = selectedMonth.split("-")[1];
                    setSelectedMonth(`${e.target.value}-${month}`);
                  }}
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            /* Daily and Month-to-Date date selector */
            <div className="relative">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Select Date
              </label>

              <button
                type="button"
                onClick={() => setShowCalendar(!showCalendar)}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-left dark:border-gray-700 dark:bg-gray-900"
              >
                {selectedDateString}
              </button>

              {showCalendar && (
                <div className="absolute left-0 z-50 mt-2 rounded-xl border border-gray-200 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-900">
                  <DayPicker
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (!date) return;

                      setSelectedDate(date);
                      setShowCalendar(false);

                      const today = formatDate(new Date());
                      const selected = formatDate(date);

                      if (selected > today) {
                        setDateError("Date cannot be in the future.");
                      } else {
                        setDateError("");
                      }
                    }}
                    modifiers={{
                      future: (date) =>
                        formatDate(date) > formatDate(new Date()),
                    }}
                    modifiersClassNames={{
                      future: "future-date",
                    }}
                    showOutsideDays
                  />
                </div>
              )}

              {/* Future date validation */}
              {dateError && (
                <p className="mt-2 text-sm text-red-500">
                  {dateError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Report heading and statistics */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white">
          {reportNames[reportType]}
        </h2>

        {loading && (
          <p className="mb-4 text-sm text-gray-500">
            Loading report...
          </p>
        )}

        {error && (
          <p className="mb-4 text-sm text-red-500">
            {error}
          </p>
        )}

        {/* Statistics cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]"
            >
              <p className="text-sm text-gray-500">{item.title}</p>

              <h3 className="mt-3 text-2xl font-bold text-gray-800 dark:text-white">
                {loading ? "..." : item.value}
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                {item.unit}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly glucose trend chart */}
      {reportType === "monthly" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <h2 className="mb-2 text-lg font-semibold text-gray-800 dark:text-white">
            Monthly Glucose Trend
          </h2>

          <p className="mb-5 text-sm text-gray-500">
            Track how your glucose levels change throughout the selected month.
          </p>

          {loading ? (
            <p className="text-sm text-gray-500">
              Loading chart...
            </p>
          ) : error ? (
            <p className="text-sm text-red-500">
              Unable to load chart.
            </p>
          ) : monthlyReadings.length === 0 ? (
            <p className="text-sm text-gray-500">
              No readings available to display in the chart.
            </p>
          ) : (
            <div className="w-full">
              <Chart
                options={chartOptions}
                series={chartSeries}
                type="line"
                height={350}
              />
            </div>
          )}
        </div>
      )}

      {/* Reading details */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white">
          Reading Details
        </h2>

        {loading ? (
          <p className="text-sm text-gray-500">
            Fetching readings...
          </p>
        ) : error ? (
          <p className="text-sm text-red-500">
            Unable to load reading details.
          </p>
        ) : reportData && reportData.totalReadings === 0 ? (
          <p className="text-sm text-gray-500">
            No readings found for this report.
          </p>
        ) : reportData && reportType === "daily" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="px-4 py-3 font-medium text-gray-500">
                    Time Slot
                  </th>
                  <th className="px-4 py-3 font-medium text-gray-500">
                    Glucose Value
                  </th>
                </tr>
              </thead>

              <tbody>
                {reportData.readings?.map((reading) => (
                  <tr
                    key={reading.id}
                    className="border-b border-gray-100 dark:border-gray-800"
                  >
                    <td className="px-4 py-3 text-gray-800 dark:text-white">
                      {slotNames[reading.time_slot] || reading.time_slot}
                    </td>

                    <td className="px-4 py-3 font-medium text-gray-800 dark:text-white">
                      {reading.glucose_value} mg/dL
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : reportData ? (
          <p className="text-sm text-gray-500">
            This report contains aggregate statistics for{" "}
            {reportData.startDate} to {reportData.endDate}. Individual
            readings are available in the Daily Report.
          </p>
        ) : null}
      </div>
    </div>
  );
}
