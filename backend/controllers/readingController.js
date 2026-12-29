
const pool = require("../config/db");

// Shared demo user for the public Sweety application
const DEMO_USER_ID = Number(process.env.DEMO_USER_ID);

console.log("Sweety Demo User ID:", DEMO_USER_ID);

const validSlots = [
    "morning",
    "after_breakfast",
    "after_lunch",
    "after_dinner"
];

// Validate demo user configuration
const validateDemoUser = () => {
    if (
        !Number.isInteger(DEMO_USER_ID) ||
        DEMO_USER_ID <= 0
    ) {
        throw new Error(
            "Invalid DEMO_USER_ID. Check backend .env"
        );
    }

    return DEMO_USER_ID;
};

// Validate date format and prevent future dates
const isValidDate = (dateString) => {
    if (
        typeof dateString !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
    ) {
        return false;
    }

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) return false;

    // Check that the date is a real calendar date
    if (
        date.getFullYear() !== Number(dateString.slice(0, 4)) ||
        date.getMonth() + 1 !== Number(dateString.slice(5, 7)) ||
        date.getDate() !== Number(dateString.slice(8, 10))
    ) {
        return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return date <= today;
};

// Validate glucose value
const isValidGlucoseValue = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isInteger(Number(value))
    ) {
        return false;
    }

    return Number(value) >= 40 && Number(value) <= 600;
};

// Validate reading fields
const validateReadingFields = (
    reading_date,
    time_slot,
    glucose_value
) => {
    if (
        !reading_date ||
        !time_slot ||
        glucose_value === undefined
    ) {
        return "Date, time slot and glucose value are required.";
    }

    if (!isValidDate(reading_date)) {
        return "Date cannot be in the future or invalid.";
    }

    if (!validSlots.includes(time_slot)) {
        return "Please select a valid time slot.";
    }

    if (!isValidGlucoseValue(glucose_value)) {
        return "Value must be between 40 and 600 mg/dl.";
    }

    return null;
};

// CREATE READING
const createReading = async (req, res) => {
    try {
        const userId = validateDemoUser();

        const {
            reading_date,
            time_slot,
            glucose_value
        } = req.body;

        const validationError = validateReadingFields(
            reading_date,
            time_slot,
            glucose_value
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        // Check duplicate reading
        const existingReading = await pool.query(
            `SELECT id
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3`,
            [userId, reading_date, time_slot]
        );

        if (existingReading.rows.length > 0) {
            return res.status(409).json({
                message: `You already have an ${time_slot} reading for this date.`
            });
        }

        // Check maximum four readings per day
        const countResult = await pool.query(
            `SELECT COUNT(*)
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2`,
            [userId, reading_date]
        );

        if (Number(countResult.rows[0].count) >= 4) {
            return res.status(400).json({
                message: "You can add only 4 readings per day."
            });
        }

        // Insert reading
        const result = await pool.query(
            `INSERT INTO readings
             (user_id, reading_date, time_slot, glucose_value)
             VALUES ($1, $2, $3, $4)
             RETURNING id, reading_date, time_slot,
                       glucose_value, created_at`,
            [
                userId,
                reading_date,
                time_slot,
                Number(glucose_value)
            ]
        );

        return res.status(201).json({
            message: "Glucose reading added successfully!",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error("Create reading error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "A reading already exists for this slot and date."
            });
        }

        return res.status(500).json({
            message: "Server error while adding reading."
        });
    }
};

// GET PAGINATED READINGS
const getReadings = async (req, res) => {
    try {
        const userId = validateDemoUser();

        const page = Number.parseInt(req.query.page, 10) || 1;
        const limit = 5;

        if (!Number.isInteger(page) || page < 1) {
            return res.status(400).json({
                message: "Page number must be a positive integer."
            });
        }

        const offset = (page - 1) * limit;

        const countResult = await pool.query(
            `SELECT COUNT(*)
             FROM readings
             WHERE user_id = $1`,
            [userId]
        );

        const totalReadings = Number(
            countResult.rows[0].count
        );

        const totalPages = Math.ceil(
            totalReadings / limit
        );

        const result = await pool.query(
            `SELECT id, reading_date, time_slot,
                    glucose_value, created_at, updated_at
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        return res.status(200).json({
            count: totalReadings,
            totalPages,
            currentPage: page,
            limit,
            readings: result.rows
        });

    } catch (error) {
        console.error("Get readings error:", error);

        return res.status(500).json({
            message: "Server error while fetching readings."
        });
    }
};

// UPDATE READING
const updateReading = async (req, res) => {
    try {
        const userId = validateDemoUser();

        const readingId = Number(req.params.id);

        const {
            reading_date,
            time_slot,
            glucose_value
        } = req.body;

        if (!Number.isInteger(readingId) || readingId <= 0) {
            return res.status(400).json({
                message: "Invalid reading ID."
            });
        }

        const validationError = validateReadingFields(
            reading_date,
            time_slot,
            glucose_value
        );

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        // Check whether reading exists
        const existing = await pool.query(
            `SELECT id
             FROM readings
             WHERE id = $1 AND user_id = $2`,
            [readingId, userId]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        // Check duplicate date and slot
        const duplicate = await pool.query(
            `SELECT id
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3
             AND id <> $4`,
            [userId, reading_date, time_slot, readingId]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                message: `You already have an ${time_slot} reading for this date.`
            });
        }

        // Update reading
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 glucose_value = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING id, reading_date, time_slot,
                       glucose_value, updated_at`,
            [
                reading_date,
                time_slot,
                Number(glucose_value),
                readingId,
                userId
            ]
        );

        return res.status(200).json({
            message: "Glucose reading updated successfully!",
            reading: result.rows[0]
        });

    } catch (error) {
        console.error("Update reading error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "A reading already exists for this slot and date."
            });
        }

        return res.status(500).json({
            message: "Server error while updating reading."
        });
    }
};

// DELETE READING
const deleteReading = async (req, res) => {
    try {
        const userId = validateDemoUser();

        const readingId = Number(req.params.id);

        if (!Number.isInteger(readingId) || readingId <= 0) {
            return res.status(400).json({
                message: "Invalid reading ID."
            });
        }

        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [readingId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        return res.status(200).json({
            message: "Glucose reading deleted successfully!"
        });

    } catch (error) {
        console.error("Delete reading error:", error);

        return res.status(500).json({
            message: "Server error while deleting reading."
        });
    }
};

module.exports = {
    createReading,
    getReadings,
    updateReading,
    deleteReading
};
