const Board = require("../models/Board");
const Task = require("../models/Task");
const Workspace = require("../models/Workspace");

// @desc    Create a board inside a workspace
// @route   POST /api/boards
exports.createBoard = async (req, res) => {
  try {
    const { name, workspaceId, socketId } = req.body;

    // Verify user belongs to this workspace
    const workspace = await Workspace.findById(workspaceId);
    if (
      !workspace ||
      !workspace.members.some(
        (m) => m.user.toString() === req.user._id.toString(),
      )
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to add boards to this workspace" });
    }

    const board = await Board.create({ name, workspace: workspaceId });

    // --- REAL-TIME EMIT ---
    const io = req.app.get("socketio");

    if (socketId) {
      // Send to everyone EXCEPT the creator
      io.to(`workspace:${workspaceId}`)
        .except(socketId)
        .emit("boardCreated", board);
    } else {
      io.to(`workspace:${workspaceId}`).emit("boardCreated", board);
    }

    res.status(201).json(board);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all boards for a workspace
// @route   GET /api/boards/:workspaceId
exports.getWorkspaceBoards = async (req, res) => {
  try {
    const boards = await Board.find({ workspace: req.params.workspaceId });
    res.json(boards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- TASK LOGIC ---

// @desc    Create a task inside a board
// @route   POST /api/boards/tasks
exports.createTask = async (req, res) => {
  try {
    const { title, description, boardId, priority, status } = req.body;
    const task = await Task.create({
      title,
      description,
      board: boardId,
      priority,
      status,
    });

    const io = req.app.get("socketio");
    io.to(task.board.toString()).emit("taskCreated", task);

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const io = req.app.get("socketio");
    const roomId = task.board.toString();

    console.log("--- Socket Debug ---");
    console.log("1. Task Board ID (Room):", roomId);

    // Check if the room actually has anyone in it
    const clientsInRoom = io.sockets.adapter.rooms.get(roomId);
    console.log(
      "2. Active users in this room:",
      clientsInRoom ? clientsInRoom.size : 0,
    );

    io.to(roomId).emit("taskUpdated", task);
    console.log("3. Emit sent to room:", roomId);

    res.json(task);
  } catch (error) {
    console.error("Socket Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all tasks for a board
// @route   GET /api/boards/:boardId/tasks
exports.getBoardTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ board: req.params.boardId });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/boards/tasks/:id
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    await task.deleteOne();

    // Emit socket so it disappears for everyone
    const io = req.app.get("socketio");
    io.to(task.board.toString()).emit("taskDeleted", req.params.id);

    res.json({ message: "Task removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
