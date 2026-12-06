import express from "express";
import { pool } from "./db.js";
import path from "path";
import fs from "fs/promises";
import multer from "multer";
import { randomUUID } from "crypto";
import {  authService } from './auth/service.js';
import cookieParser from "cookie-parser";

export const app = express();


const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

app.use(express.json());

app.use(cookieParser());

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

// Books ------------------------------------------------
app.get("/api/getbooks", async (_request, response) => {
  try {
    const result = await pool.query(`
      SELECT id, title, author, image_file, notes
      FROM book
      ORDER BY displayorder ASC NULLS LAST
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
    const imageFile = await pool.query(
      "SELECT image_file FROM book WHERE id = $1",
      [request.params.id]
    );

    if (imageFile.rows.length === 0) {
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
      imageFile.rows[0].image_file
    );

    // Send the actual image
    response.sendFile(imagePath);

  } catch (error) {
    console.error(error);
    response.sendStatus(500);
  }
});

app.post("/api/books/add", upload.single("image"), 
  authService.authenticateAccessToken,
  async (request, response) => {
  try {
    const { title, author, notes, image_file  } = request.body;

    if (!image_file) {
      return response.status(400).json({
        status: "error",
        message: "image_file is required",
      });
    }

    if (request.file ) {
      if ( process.env.NODE_ENV === "development" )
        console.log("Saving image file not supported for Dev");
      else 
        await saveImageFile(image_file, request.file);
    }

    const id = randomUUID();

    const result = await pool.query(
      `INSERT INTO book (id, title, author, notes, image_file)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, title, author, notes, image_file`,
      [id, title, author, notes, image_file ]
    );

    response.status(201).json({
      status: "ok",
      book: result.rows[0]
    });

  } catch (error) {
    console.error("Failed to create book:", error);

    response.status(500).json({
      status: "error",
      message: "Failed to create book"
    });
  }
});

app.post("/api/books/update/:id", upload.single("image"), 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { title, author, notes, image_file  } = request.body;
    const { id } = request.params;
    try {
      if (!image_file || !title || !author) {
        return response.status(400).json({
          status: "error",
          message: "Mandatory field(s) missing",
        });
      }

      if (request.file ) {
        if ( process.env.NODE_ENV === "development" )
          console.log("Saving image file not supported for Dev");
        else 
          await saveImageFile(image_file, request.file);
      }

      const result = await pool.query(
        `UPDATE book 
        SET title=$2, author=$3, notes=$4, image_file=$5
        WHERE id = $1
        RETURNING id, title, author, notes, image_file`,
        [id, title, author, notes, image_file ]
      );

      response.status(201).json({
        status: "ok",
        book: result.rows[0]
      });
    } 
    catch (error) {
      console.error("Failed to update book:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to update book"
      });
    }
});

app.post("/api/books/delete/:id", 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { id } = request.params;
    try {
      if (!id) {
        return response.status(400).json({
          status: "error",
          message: "Book ID is missing",
        });
      }

      await pool.query(
        `DELETE FROM book 
        WHERE id = $1`,
        [id]
      );

      response.status(200).json({
        status: "ok"
      });
    } 
    catch (error) {
      console.error("Failed to delete book:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to delete book"
      });
    }
});

// common -------------------------------------
async function saveImageFile(image_file: string, file: Express.Multer.File): Promise<void>
{
    // Extract only the filename from a path, removing any directory components
    const safeFileName = path.basename(image_file);

    if (safeFileName !== image_file) 
      throw new Error("Invalid image filename");

    // Get image root directory from PostgreSQL
    const settingsResult = await pool.query(
      `SELECT value FROM settings WHERE key = 'bookImageRoot'`
    );

    if (settingsResult.rows.length === 0) {
      throw new Error("bookImageRoot setting not found");
    }

    const imageRoot = settingsResult.rows[0].value;

    // Ensure directory exists
    await fs.mkdir(imageRoot, { recursive: true });

    // Full image path
    const imagePath = path.join(imageRoot, safeFileName);

    // Save uploaded image
    await fs.writeFile(imagePath, file.buffer);
}

// Dict --------------------------------------------------
app.get("/api/dict/ec", 
  async (_request, response) => {
  try {
    const result = await pool.query(`
      SELECT id, eng, cro
      FROM engcro
      ORDER BY eng
    `);

    response.json({
      status: "ok",
      count: result.rowCount,
      words: result.rows
    });

  } catch (error) {
    console.error("Failed to fetch words:", error);

    response.status(500).json({
      status: "error",
      message: "Failed to retrieve words"
    });
  }
});

app.post("/api/dict/update/:id", 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { id } = request.params;
    const { eng, cro  } = request.body;

    try {
      if (!id) {
        return response.status(400).json({
          status: "error",
          message: "Word ID is missing",
        });
      }

      await pool.query(
        `UPDATE engcro
        SET eng=$2, cro=$3 
        WHERE id = $1`,
        [id, eng, cro]
      );

      response.status(200).json({
        status: "ok"
      });
    } 
    catch (error) {
      console.error("Failed to update word:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to update word"
      });
    }
});

app.post("/api/dict/delete/:id", 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { id } = request.params;
    try {
      if (!id) {
        return response.status(400).json({
          status: "error",
          message: "Word ID is missing",
        });
      }

      await pool.query(
        `DELETE FROM engcro 
        WHERE id = $1`,
        [id]
      );

      response.status(200).json({
        status: "ok"
      });
    } 
    catch (error) {
      console.error("Failed to delete word:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to delete word"
      });
    }
});

app.post("/api/dict/add", 
  authService.authenticateAccessToken,
  async (req, res) => {
    try {
      const { eng, cro } = req.body;
      const id = randomUUID();

      const result = await pool.query(
        `INSERT INTO engcro ( eng, cro, id)
        VALUES ($1, $2, $3)
        RETURNING id`,
        [eng, cro, id]
      );

      res.json({
        status: "ok",
        id: result.rows[0].id
      });

    } catch (error) {
      console.error(error);
      res.status(500).send("Could not add word.");
    }
});

// ----Gadgets------------------------------------------------------------------------
app.post("/api/gadgets/delete/:id", 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { id } = request.params;
    try {
      if (!id) {
        return response.status(400).json({
          status: "error",
          message: "Gadget ID is missing",
        });
      }

      await pool.query(
        `DELETE FROM gadgets
        WHERE id = $1`,
        [id]
      );

      response.status(200).json({
        status: "ok"
      });
    } 
    catch (error) {
      console.error("Failed to delete gadget:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to delete gadget"
      });
    }
});

app.post("/api/gadgets/add", upload.single("image"), 
  authService.authenticateAccessToken,
  async (request, response) => {
  try {
    const { title, content, image_file  } = request.body;

    if (!image_file) {
      return response.status(400).json({
        status: "error",
        message: "image_file is required",
      });
    }

    if (request.file ) {
      if ( process.env.NODE_ENV === "development" )
        console.log("Saving image file not supported for Dev");
      else 
        await saveImageFile(image_file, request.file);
    }

    const id = randomUUID();
    const result = await pool.query(
      `INSERT INTO gadgets (id, title, content, image_file)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, content, image_file`,
      [id, title, content, image_file ]
    );

    response.status(201).json({
      status: "ok",
      gadget: result.rows[0]
    });

  } catch (error) {
    console.error("Failed to create gadget:", error);

    response.status(500).json({
      status: "error",
      message: "Failed to create gadget"
    });
  }
});

app.post("/api/gadgets/update/:id", upload.single("image"), 
  authService.authenticateAccessToken,
  async (request, response) => {
    const { title, content, image_file  } = request.body;
    const { id } = request.params;
    try {
      if (!image_file || !title || !content) {
        return response.status(400).json({
          status: "error",
          message: "Mandatory field(s) missing",
        });
      }

      if (request.file ) {
        if ( process.env.NODE_ENV === "development" )
          console.log("Saving image file not supported for Dev");
        else 
          await saveImageFile(image_file, request.file);
      }

      const result = await pool.query(
        `UPDATE gadgets 
        SET title=$2, content=$3, image_file=$4
        WHERE id = $1
        RETURNING id, title, content, image_file`,
        [id, title, content, image_file ]
      );

      response.status(201).json({
        status: "ok",
        gadget: result.rows[0]
      });
    } 
    catch (error) {
      console.error("Failed to update gadget:", error);
      response.status(500).json({
        status: "error",
        message: "Failed to update gadget"
      });
    }
});

app.get("/api/gadgets", async (_request, response) => {
  try {
    const result = await pool.query(`
      SELECT * FROM gadgets
      ORDER BY title
    `);

    response.json({
      status: "ok",
      count: result.rowCount,
      gadgets: result.rows
    });

  } catch (error) {
    console.error("Failed to fetch gadgets:", error);

    response.status(500).json({
      status: "error",
      message: "Failed to retrieve gadgets"
    });
  }
});

app.get("/api/gadgets/:id/image", async (request, response) => {
  try {
    // Get the filename belonging to this gadget
    const gadgetResult = await pool.query(
      "SELECT image_file FROM gadgets WHERE id = $1",
      [request.params.id]
    );

    console.log('gadgetResult.rows:', gadgetResult.rows);

    if (gadgetResult.rows.length === 0) {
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
      gadgetResult.rows[0].image_file
    );

    // Send the actual image
    response.sendFile(imagePath);

  } catch (error) {
    console.error(error);
    response.sendStatus(500);
  }
});


