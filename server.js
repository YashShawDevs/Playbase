const express = require("express");
const multer = require("multer");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const dotenv = require("dotenv");
const oracledb = require("oracledb");
const bcrypt = require("bcryptjs"); 
const session = require("express-session"); 
const bodyParser = require('body-parser');
const fs = require("fs");

dotenv.config();
const app = express();
// Set up middleware for security (Helmet)
app.use(helmet());

// Enable CORS for all requests
app.use(cors());

// To parse JSON bodies
app.use(express.json());

// Set up session middleware (ensure it's placed before routes that need session access)
app.use(session({
  secret: '713b9cbc18d88ce200f98f8563d3fcb48ee6e2f6f171f27960be7248926c96f1b77066fcfa477087166d8e45768de8093a2a2da4be3be96fd43fc7d5a86d237e', // Change this to a secure string
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set 'true' if you're using HTTPS in production
}));

// Serve login page at the root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

// Serve static HTML/CSS/JS files from 'public' folder after the login route
app.use(express.static(path.join(__dirname, "public")));

// Serve the main page after successful login
app.get("/index", (req, res) => {
  if (req.session && req.session.username) {
    res.sendFile(path.join(__dirname, "public", "index.html"));
  } else {
    res.redirect("/"); // Redirect to login page if not logged in
  }
});

// Set up storage engine for multer (only video files)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // Store the video file in the 'uploads' folder
  },
  filename: function (req, file, cb) {
    // Save the video file with a unique name using the current timestamp
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // Set file size limit to 200MB (adjust as needed)
  fileFilter: function (req, file, cb) {
    const fileTypes = /mp4|mov|avi|mkv/;
    const extname = fileTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = fileTypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error("Only video files are allowed!"));
    }
  },
});

// Database connection configuration
const dbConfig = {
  user: process.env.DB_USER || "your_username",
  password: process.env.DB_PASSWORD || "your_password",
  connectionString: process.env.DB_CONNECTION_STRING || "localhost/XE or localhost/XEPDB1",
};

// Function to load data on server start
let loadedData = [];
async function loadData() {
  let connection;
  try {
    connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(`SELECT * FROM videos`);

    loadedData = result.rows.map((row) => ({
      id: Number(row[0]),
      title: String(row[1]),
      description: String(row[2]),
      tags: String(row[3]),
      videoPath: String(row[4]),
    }));

    console.log("Loaded data from database");
  } catch (err) {
    console.error("Error loading data on server start:", err);
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error("Error closing database connection:", err);
      }
    }
  }
}

// Route to get loaded data
app.get("/api/videos", (req, res) => {
  try {
    res.json(loadedData);
  } catch (error) {
    console.error("Error serializing data:", error);
    res.status(500).send({ message: "Error serializing data." });
  }
});

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Route to upload video
app.post("/upload-video", upload.single("videoFile"), async (req, res) => {
  const { title, description, tags } = req.body;
  const videoPath = req.file ? `/uploads/${req.file.filename}` : null;

  if (!title || !description || !tags || !videoPath) {
    return res.status(400).json({ message: "Please provide all fields and a video file." });
  }

  try {
    const connection = await oracledb.getConnection(dbConfig);
    await connection.execute(
      `INSERT INTO videos (title, description, tags, video_path) 
       VALUES (:title, :description, :tags, :videoPath)`,
      { title, description, tags, videoPath }
    );
    await connection.commit();
    await connection.close();

    loadedData.push({ title, description, tags, videoPath });
    res.json({ message: "Video uploaded successfully!", videoPath });
    await loadData();
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ message: "Database error", error: err.message });
  }
});



// Route for user signup
app.post("/signup", async (req, res) => {
  const { username, password } = req.body;

  // Validate password
  if (!username || !password) {
    return res.status(400).json({ message: "Please provide both username and password." });
  }

  try {
    const connection = await oracledb.getConnection(dbConfig);

    // Check if the username already exists
    const checkUserResult = await connection.execute(
      `SELECT * FROM users WHERE username = :username`,
      { username }
    );

    if (checkUserResult.rows.length > 0) {
      return res.status(400).json({ message: "Username already exists." });
    }

    // Hash the password before storing it
    const hashedPassword = await bcrypt.hash(password, 10);

    await connection.execute(
      `INSERT INTO users (username, password) VALUES (:username, :password)`,
      { username, password: hashedPassword }
    );
    await connection.commit();
    await connection.close();

    res.json({ message: "User registered successfully!" });
  } catch (error) {
    console.error("Error during signup:", error);
    res.status(500).json({ message: "Error registering user." });
  }
});

// Route for user login
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Please provide both username and password." });
  }

  try {
    const connection = await oracledb.getConnection(dbConfig);
    const result = await connection.execute(
      `SELECT id, username, password FROM users WHERE username = :username AND ROWNUM = 1`,
      { username }
    );

    console.log("Database query result:", result); // Log the query result

    if (result.rows.length === 0) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    const user = result.rows[0]; // Assuming result.rows is an array of rows
    const storedPassword = user[2]; // Password is in the third column (index 2)

    console.log("Stored password (hashed):", storedPassword); // Log the stored password

    // Compare the provided password with the stored hashed password
    const isPasswordMatch = await bcrypt.compare(password, storedPassword);
    console.log("Password match:", isPasswordMatch); // Log if passwords match

    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Invalid username or password." });
    }

    // Store username in session
    req.session.username = user[1]; // Store the username in session
    res.json({ message: "Login successful!" });
  } catch (error) {
    console.error("Error during login:", error);
    res.status(500).json({ message: "Error logging in." });
  }
});

// logout route
app.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Error during logout" });
    }
    res.json({ message: "Logout successful!" });
  });
});

// DELETE route to handle video deletion (from DB and FS)
app.delete('/api/videos/:id', async (req, res) => {
  const videoid = req.params.id;

  let connection;
  try {
    // 1. Connect to the Oracle Database
    connection = await oracledb.getConnection(dbConfig);

    // 2. Get video metadata from DB (specifically, the video path)
    // Update SQL query to use VIDEO_ID instead of ID
    const result = await connection.execute(
      `SELECT VIDEO_PATH FROM VIDEOS WHERE VIDEO_ID = :id`,  // Correct column name
      [videoid]
    );


    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Video not found in database' });
    }

    const videoPath = result.rows[0][0];

    // 3. Delete video from DB
    const deleteQuery = `
      DELETE FROM VIDEOS
      WHERE VIDEO_ID = :id
    `;
    await connection.execute(deleteQuery, [videoid]);
    await connection.commit(); // Commit the transaction to ensure the deletion

    // 4. Delete video file from the file system (if it exists)
    const filePath = path.join(__dirname, videoPath);  // Ensure this path is correct
    fs.unlink(filePath, (err) => {
      if (err) {
        console.error('Error deleting video file from file system:', err);
        return res.status(500).json({ message: 'Failed to delete video file' });
      }

      console.log('Video file deleted from file system');
    });
    await loadData();
   
    // 5. Respond with success message
    res.json({ message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ message: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing database connection:', err);
      }
    }
  }
});

// Other middleware and configurations
app.get("/api/videos/search", async (req, res) => {
  const searchQuery = req.query.q;

  if (!searchQuery) {
    return res.status(400).json({ message: "Search query is required." });
  }

  try {
    console.log("Connecting to database...");
    const connection = await oracledb.getConnection(dbConfig);
    console.log("Connected. Executing search query...");

    const result = await connection.execute(
      `SELECT id, title, description, tags, video_path
       FROM videos
       WHERE LOWER(title) LIKE LOWER(:searchQuery)
          OR LOWER(description) LIKE LOWER(:searchQuery)
          OR LOWER(tags) LIKE LOWER(:searchQuery)`,
      { searchQuery: `%${searchQuery}%` }
    );

    console.log("Query executed, processing results...");
    const videos = result.rows.map(([id, title, description, tags, video_path]) => ({
      id,
      title,
      description,
      tags,
      videoPath: video_path,
    }));

    await connection.close();
    console.log("Results processed, sending response...");
    res.json(videos);
  } catch (error) {
    console.error("Error during search:", error);  // This should print the exact error in the server console
    res.status(500).json({ message: "Error searching videos." });
  }
});

// Route to fetch the username from session
app.get("/api/username", (req, res) => {
  if (req.session && req.session.username) {
    res.json({ username: req.session.username });
  } else {
    res.status(401).json({ message: "User not authenticated" });
  }
});


// Centralized error-handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "An internal server error occurred.", error: err.message });
});

// Start the server using environment variable PORT
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  loadData();
});
