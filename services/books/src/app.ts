import express from "express";
import { pool } from "./db.js";

export const app = express();

app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/health/db", async (_request, response) => {
  try {
    const res = await pool.query("SELECT * FROM settings");
    response.json({ status: "ok", 
                    database: "connected",
                    settings: res.rows
                  });
  } catch (error) {
    console.error("Database health check failed:", error);
    response.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.get("/api/getbooks", async (_request, response) => {
  try {
    const result = await pool.query(`
      SELECT id, title, author, image_path, notes
      FROM book
      ORDER BY title ASC
    `);

    response.json({
      status: "ok",
      count: result.rowCount,
      books: result.rows
    });

  } catch (error) {
    console.error("Failed to fetch books:", error);

    response.status(500).json({
      status: "error",
      message: "Failed to retrieve books"
    });
  }
});

