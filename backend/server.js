require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const server = http.createServer(app);

// Allow frontend access
app.use(cors());
app.use(express.json());

// Attach socket.io
const io = require('socket.io')(server, {
  cors: { origin: "*" }
});
app.set("io", io);

// Basic test route
app.get("/", (req, res) => {
  res.send("FocusFlow backend running");
});

// Endpoint to get local network IP
app.get("/api/config", (req, res) => {
  const { networkInterfaces } = require('os');
  const nets = networkInterfaces();
  let localIp = 'localhost';

  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      // Skip internal (i.e. 127.0.0.1) and non-ipv4 addresses
      if (net.family === 'IPv4' && !net.internal) {
        // Prefer 192.168.x.x networks usually
        localIp = net.address;
      }
    }
  }
  res.json({ ip: localIp, port: process.env.PORT || 5000 });
});

// Load routes safely
try {
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/session", require("./routes/session"));
  app.use("/api/monitor", require("./routes/monitor"));
  app.use('/api/exam', require('./routes/exam'));
} catch (err) {
  console.warn("⚠️ Some routes not loaded yet:", err.message);
}

// Socket.io (Teacher Dashboard)
io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);

  socket.on("join-teacher", () => {
    socket.join("teacher-room");
    console.log("👨‍🏫 Teacher joined dashboard");
  });

  socket.on("disconnect", () => {
    console.log("❌ Socket disconnected:", socket.id);
  });

  // Student stream relay
  socket.on("student-stream", (data) => {
    if (data?.sessionId) {
      io.to("teacher-room").emit("student-stream", data);
    }
  });

  socket.on("join-session", (data) => {
    if (data?.sessionId) socket.join(data.sessionId);
  });

  // Mobile App Events
  socket.on("mobile-connect", (data) => {
    console.log("📱 Mobile connected for session:", data?.sessionId);
    if (data?.sessionId) {
      io.to("teacher-room").emit("monitor-event", {
        sessionId: data.sessionId,
        type: "MOBILE_CONNECTED",
        timestamp: new Date(),
        meta: { socketId: socket.id }
      });
      // Notify student
      io.to(data.sessionId).emit("mobile-verified", { connected: true });
    }
  });

  socket.on("mobile-violation", (data) => {
    console.log("⚠️ Mobile violation:", data);
    if (data?.sessionId) {
      io.to("teacher-room").emit("monitor-event", {
        sessionId: data.sessionId,
        type: "MOBILE_USE_DETECTED",
        timestamp: new Date(),
        meta: { reason: "App backgrounded/closed" }
      });
    }
  });
});

// Environment variables
const PORT = process.env.PORT || 5000;
const MONGO = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/focusflow";

// Connect to MongoDB (clean version for new Mongoose)
mongoose
  .connect(MONGO)
  .then(() => {
    console.log("✅ MongoDB connected");
    // Listen on 0.0.0.0 to accept external connections
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on port ${PORT}`);

      // Log LAN IP
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          if (net.family === 'IPv4' && !net.internal) {
            console.log(`📱 Mobile Connect URL: http://${net.address}:${PORT}`);
          }
        }
      }
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    console.log("⚠️ Starting server without database connection...");
    server.listen(PORT, () =>
      console.log(`🚀 Server running on port ${PORT} (Offline Mode)`)
    );
  });
