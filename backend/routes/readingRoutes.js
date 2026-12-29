
const express = require("express");
const router = express.Router();

const {
    createReading,
    getReadings,
    updateReading,
    deleteReading
} = require("../controllers/readingController");

// Public reading routes
router.post("/", createReading);
router.get("/", getReadings);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);

module.exports = router;
