import express from "express";
import { pool } from "./db.js";
import path from "path";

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



app.get("/api/books/:id/image", async (request, response) => {
  try {
    // Get the filename belonging to this book
    const bookResult = await pool.query(
      "SELECT image_path FROM book WHERE id = $1",
      [request.params.id]
    );

    if (bookResult.rows.length === 0) {
      return response.sendStatus(404);
    }

    // Get the image directory from settings
    const imgRoot = await pool.query(
      "SELECT value FROM settings WHERE key = 'bookImageRoot'"
    );

    if (imgRoot.rows.length === 0) {
      return response.sendStatus(500);
    }

    // Combine directory and filename
    const imagePath = path.join(
      imgRoot.rows[0].value,
      bookResult.rows[0].image_path
    );

    // Send the actual image
    response.sendFile(imagePath);

  } catch (error) {
    console.error(error);
    response.sendStatus(500);
  }
});