
const pool = require("../config/db");

const validSlots = [
    "morning",
    "after_breakfast",
    "after_lunch",
    "after_dinner"
];

// Helper: validate date format and prevent future dates
const isValidDate = (dateString) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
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


// CREATE READING
const createReading = async (req, res) => {
    try {
        const { reading_date, time_slot, glucose_value } = req.body;
        const userId = req.user.id;

        if (!reading_date || !time_slot || glucose_value === undefined) {
            return res.status(400).json({
                message: "Date, time slot and glucose value are required."
            });
        }

        if (!isValidDate(reading_date)) {
            return res.status(400).json({
                message: "Date cannot be in the future or invalid."
            });
        }

        if (!validSlots.includes(time_slot)) {
            return res.status(400).json({
                message: "Please select a valid time slot."
            });
        }

        if (
            !Number.isInteger(Number(glucose_value)) ||
            Number(glucose_value) < 40 ||
            Number(glucose_value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        // Check whether this user already has this slot on this date
        const existingReading = await pool.query(
            `SELECT id FROM readings
             WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3`,
            [userId, reading_date, time_slot]
        );

        if (existingReading.rows.length > 0) {
            return res.status(409).json({
                message: `You already have an ${time_slot} reading for this date.`
            });
        }

        // Check maximum four readings per day
        const countResult = await pool.query(
            `SELECT COUNT(*) FROM readings
             WHERE user_id = $1 AND reading_date = $2`,
            [userId, reading_date]
        );

        if (Number(countResult.rows[0].count) >= 4) {
            return res.status(400).json({
                message: "You can add only 4 readings per day."
            });
        }

        const result = await pool.query(
            `INSERT INTO readings
             (user_id, reading_date, time_slot, glucose_value)
             VALUES ($1, $2, $3, $4)
             RETURNING id, reading_date, time_slot, glucose_value, created_at`,
            [userId, reading_date, time_slot, Number(glucose_value)]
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


// GET ALL READINGS FOR LOGGED-IN USER
const getReadings = async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT id, reading_date, time_slot, glucose_value,
                    created_at, updated_at
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, created_at DESC`,
            [userId]
        );

        return res.status(200).json({
            count: result.rows.length,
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
        const userId = req.user.id;
        const readingId = req.params.id;
        const { reading_date, time_slot, glucose_value } = req.body;

        if (!reading_date || !time_slot || glucose_value === undefined) {
            return res.status(400).json({
                message: "Date, time slot and glucose value are required."
            });
        }

        if (!isValidDate(reading_date)) {
            return res.status(400).json({
                message: "Date cannot be in the future or invalid."
            });
        }

        if (!validSlots.includes(time_slot)) {
            return res.status(400).json({
                message: "Please select a valid time slot."
            });
        }

        if (
            !Number.isInteger(Number(glucose_value)) ||
            Number(glucose_value) < 40 ||
            Number(glucose_value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        // Confirm that this reading belongs to the logged-in user
        const existing = await pool.query(
            "SELECT id FROM readings WHERE id = $1 AND user_id = $2",
            [readingId, userId]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        // Check for another reading using the same date and slot
        const duplicate = await pool.query(
            `SELECT id FROM readings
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

        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 glucose_value = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4 AND user_id = $5
             RETURNING id, reading_date, time_slot, glucose_value, updated_at`,
            [reading_date, time_slot, Number(glucose_value), readingId, userId]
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
        const userId = req.user.id;
        const readingId = req.params.id;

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
