const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  },
});

// Middleware
app.use(express.json());
app.use(cors());

// Socket.IO Logic
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Join a specific board room
  socket.on("joinBoard", (boardId) => {
    socket.join(boardId);
    console.log(`User joined board: ${boardId}`);
  });

  socket.on("joinDocument", (docId) => {
    socket.join(docId);
    console.log(`User joined document: ${docId}`);
  });

  // User joins their own personal room (for direct notifications)
  socket.on("joinUser", (userId) => {
    socket.join(`user:${userId}`);
    console.log(`User joined personal room: user:${userId}`);
  });

  // User leaves personal room
  socket.on("leaveUser", (userId) => {
    socket.leave(`user:${userId}`);
  });

  socket.on("leaveRoom", (roomId) => {
    socket.leave(roomId);
    console.log(`User left room: ${roomId}`);
  });

  // Join a workspace-wide room
  socket.on("joinWorkspace", (workspaceId) => {
    socket.join(`workspace:${workspaceId}`);
    console.log(`User joined workspace room: workspace:${workspaceId}`);
  });

  socket.on("leaveWorkspace", (workspaceId) => {
    socket.leave(`workspace:${workspaceId}`);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

// Make io accessible in our routes/controllers
app.set("socketio", io);

// Database Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

// Import Routes
const authRoutes = require("./src/routes/authRoutes");
const workspaceRoutes = require("./src/routes/workspaceRoutes");
const boardRoutes = require("./src/routes/boardRoutes");
const documentRoutes = require("./src/routes/documentRoutes");

// Use Routes
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/boards", boardRoutes);
app.use("/api/documents", documentRoutes);

// Basic Route
app.get("/", (req, res) => {
  res.send("FlowSpace API is running...");
});

// const PORT = process.env.PORT || 5000;
const PORT = process.env.PORT;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
