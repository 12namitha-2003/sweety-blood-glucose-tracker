
const express = require("express");
const cors = require("cors");
require("dotenv").config({ override: true });

const pool = require("./config/db");
console.log("Database configuration check:");
console.log("User:", process.env.DB_USER);
console.log("Host:", process.env.DB_HOST);
console.log("Database:", process.env.DB_NAME);
console.log("Password loaded:", Boolean(process.env.DB_PASSWORD));
console.log("Password length:", process.env.DB_PASSWORD?.length);
const readingRoutes = require("./routes/readingRoutes");
const authRoutes = require("./routes/authRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/readings", readingRoutes);
app.use("/api/reports", reportRoutes);
// Basic server check
app.get("/", (req, res) => {
    res.json({
        message: "Sweety Blood Glucose Tracker API is running!"
    });
});

// PostgreSQL connection check
app.get("/api/health/db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            message: "PostgreSQL connected successfully!",
            databaseTime: result.rows[0].now
        });
    } catch (error) {
        console.error("Database connection error:", error.message);

        res.status(500).json({
            message: "Database connection failed."
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Sweety server running on port ${PORT}`);
});
