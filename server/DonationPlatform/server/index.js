const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

dotenv.config();

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://127.0.0.1:27017/charityflow";
const PORT = process.env.PORT || 5000;

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded donation images
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

// API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));

app.get("/api", (req, res) => {
  res.json({
    status: "ok",
    message: "CharityFlow API running",
    mongo: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

// Serve static frontend
const clientPath = path.join(__dirname, "..", "client");
app.use(express.static(clientPath));

// Fallback to index.html for any non-API path (SPA-style)
app.get(/^\/(?!api|uploads).*/, (req, res, next) => {
  const indexHtmlPath = path.join(clientPath, "index.html");
  if (fs.existsSync(indexHtmlPath)) return res.sendFile(indexHtmlPath);
  next();
});

// Central error handler (multer / unexpected errors)
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  const status = err.status || 500;
  res.status(status).json({ msg: err.message || "Server error" });
});

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`[charityflow] MongoDB connected (${MONGO_URI})`);
  } catch (err) {
    console.error(
      "[charityflow] MongoDB connection failed. Start MongoDB locally or set MONGO_URI in .env"
    );
    console.error(err.message);
  }

  const server = app.listen(PORT, () => {
    console.log(`[charityflow] Server listening on http://localhost:${PORT}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `\n[charityflow] Port ${PORT} is already in use.\n` +
          `  - Another instance of the server may already be running.\n` +
          `  - On Windows, find it with:  Get-NetTCPConnection -LocalPort ${PORT} -State Listen\n` +
          `    then stop it with:         Stop-Process -Id <PID> -Force\n` +
          `  - Or change PORT in .env to an available port.\n`
      );
    } else {
      console.error("[charityflow] Server error:", err);
    }
    process.exit(1);
  });
}

start();
