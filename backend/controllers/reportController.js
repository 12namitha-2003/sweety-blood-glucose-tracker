
const pool = require("../config/db");

// Validate YYYY-MM-DD dates
const isValidDate = (dateString) => {
    if (
        typeof dateString !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ) {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() + 1 === month &&
        date.getUTCDate() === day
    );
};

// Validate YYYY-MM month
const isValidMonth = (monthString) => {
    if (
        typeof monthString !== "string" ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthString)
    ) {
        return false;
    }

    return true;
};

// Calculate statistics for a user's readings within a date range
const getReportData = async (userId, startDate, endDate) => {
    const result = await pool.query(
        `SELECT
            MAX(glucose_value) AS highest,
            MIN(glucose_value) AS lowest,
            ROUND(AVG(glucose_value), 1) AS average,
            COUNT(*) AS total_readings
         FROM readings
         WHERE user_id = $1
         AND reading_date >= $2
         AND reading_date <= $3`,
        [userId, startDate, endDate]
    );

    const stats = result.rows[0];

    return {
        highest: stats.highest === null ? null : Number(stats.highest),
        lowest: stats.lowest === null ? null : Number(stats.lowest),
        average: stats.average === null ? null : Number(stats.average),
        totalReadings: Number(stats.total_readings)
    };
};

// 1. Daily Report
const getDailyReport = async (req, res) => {
    try {
        const { date } = req.query;

        if (!isValidDate(date)) {
            return res.status(400).json({
                message: "Please provide a valid date in YYYY-MM-DD format."
            });
        }

        const userId = process.env.DEMO_USER_ID;
        const stats = await getReportData(userId, date, date);

        const readingsResult = await pool.query(
            `SELECT id, reading_date, time_slot, glucose_value
             FROM readings
             WHERE user_id = $1 AND reading_date = $2
             ORDER BY
                CASE time_slot
                    WHEN 'morning' THEN 1
                    WHEN 'after_breakfast' THEN 2
                    WHEN 'after_lunch' THEN 3
                    WHEN 'after_dinner' THEN 4
                END`,
            [userId, date]
        );

        res.json({
            reportType: "daily",
            date,
            ...stats,
            readings: readingsResult.rows
        });

    } catch (error) {
        console.error("Daily report error:", error);
        res.status(500).json({
            message: "Failed to generate daily report."
        });
    }
};

// 2. Month-to-Date Report
const getMonthToDateReport = async (req, res) => {
    try {
        const { date } = req.query;

        if (!isValidDate(date)) {
            return res.status(400).json({
                message: "Please provide a valid date in YYYY-MM-DD format."
            });
        }

        const [year, month] = date.split("-").map(Number);

        const startDate =
            `${year}-${String(month).padStart(2, "0")}-01`;

        const stats = await getReportData(
            req.user.id,
            startDate,
            date
        );

        res.json({
            reportType: "month-to-date",
            startDate,
            endDate: date,
            ...stats
        });

    } catch (error) {
        console.error("Month-to-date report error:", error);
        res.status(500).json({
            message: "Failed to generate month-to-date report."
        });
    }
};

// 3. Monthly Report - Selected Month
const getMonthlyReport = async (req, res) => {
    try {
        const { month } = req.query;

        if (!isValidMonth(month)) {
            return res.status(400).json({
                message: "Please provide a valid month in YYYY-MM format."
            });
        }

        const [year, monthNumber] = month.split("-").map(Number);

        const startDate =
            `${year}-${String(monthNumber).padStart(2, "0")}-01`;

        // Calculate the last day of the selected month
        const lastDay = new Date(Date.UTC(year, monthNumber, 0))
            .getUTCDate();

        const endDate =
            `${year}-${String(monthNumber).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

        const userId = process.env.DEMO_USER_ID;

        const stats = await getReportData(
            userId,
            startDate,
            endDate
        );

        // Fetch individual readings for the monthly trend chart
        const readingsResult = await pool.query(
            `SELECT id, reading_date, time_slot, glucose_value
             FROM readings
             WHERE user_id = $1
             AND reading_date >= $2
             AND reading_date <= $3
             ORDER BY reading_date ASC,
                CASE time_slot
                    WHEN 'morning' THEN 1
                    WHEN 'after_breakfast' THEN 2
                    WHEN 'after_lunch' THEN 3
                    WHEN 'after_dinner' THEN 4
                END`,
            [userId, startDate, endDate]
        );

        res.json({
            reportType: "monthly",
            month,
            startDate,
            endDate,
            ...stats,
            readings: readingsResult.rows
        });

    } catch (error) {
        console.error("Monthly report error:", error);
        res.status(500).json({
            message: "Failed to generate monthly report."
        });
    }
};

module.exports = {
    getDailyReport,
    getMonthToDateReport,
    getMonthlyReport
};
