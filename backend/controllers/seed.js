
require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("./config/db");

// Demo user credentials
const demoUser = {
  name: "Demo User",
  email: "demo@sweety.com",
  password: "Demo@123",
};

// Generate a date in YYYY-MM-DD format using local time
const getDateString = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Sample glucose readings
const sampleReadings = [
  { time_slot: "morning", glucose_value: 110 },
  { time_slot: "after_breakfast", glucose_value: 145 },
  { time_slot: "after_lunch", glucose_value: 130 },
  { time_slot: "after_dinner", glucose_value: 120 },
];

const seedDatabase = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Check whether the demo user already exists
    let userResult = await client.query(
      "SELECT id FROM users WHERE email = $1",
      [demoUser.email]
    );

    let userId;

    // 2. Create the demo user if it does not exist
    if (userResult.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(demoUser.password, 10);

      userResult = await client.query(
        `INSERT INTO users (name, email, password)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [demoUser.name, demoUser.email, hashedPassword]
      );

      userId = userResult.rows[0].id;

      console.log("Demo user created successfully.");
    } else {
      userId = userResult.rows[0].id;

      console.log("Demo user already exists.");
    }

    // 3. Insert sample readings for the last 3 days
    for (let daysAgo = 2; daysAgo >= 0; daysAgo--) {
      const readingDate = getDateString(daysAgo);

      for (const reading of sampleReadings) {
        await client.query(
          `INSERT INTO readings
           (user_id, reading_date, time_slot, glucose_value)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, reading_date, time_slot)
           DO NOTHING`,
          [
            userId,
            readingDate,
            reading.time_slot,
            reading.glucose_value,
          ]
        );
      }
    }

    await client.query("COMMIT");

    console.log("Sample glucose readings inserted successfully.");
    console.log("-----------------------------------");
    console.log("Demo Login Details:");
    console.log("Email:", demoUser.email);
    console.log("Password:", demoUser.password);
    console.log("-----------------------------------");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error while seeding database:", error.message);
  } finally {
    client.release();
    await pool.end();
  }
};

seedDatabase();
