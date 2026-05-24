const express = require("express");
const router = express.Router();
const {
  createBoard,
  getWorkspaceBoards,
  createTask,
  getBoardTasks,
  updateTask,
  deleteTask,
} = require("../controllers/boardController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // Protect all board/task routes

router.post("/", createBoard);
router.get("/:workspaceId", getWorkspaceBoards);

// Task routes
router.post("/tasks", createTask);
router.get("/:boardId/tasks", getBoardTasks);
router.put("/tasks/:id", updateTask);
router.delete("/tasks/:id", deleteTask);

module.exports = router;
