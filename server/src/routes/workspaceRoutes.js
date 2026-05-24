const express = require("express");
const router = express.Router();
const {
  createWorkspace,
  getUserWorkspaces,
  deleteWorkspace,
  getWorkspaceMembers,
  addMember,
  updateMemberRole,
} = require("../controllers/workspaceController");
const { protect } = require("../middleware/authMiddleware");

// All routes here require being logged in
router.post("/", protect, createWorkspace);
router.get("/", protect, getUserWorkspaces);
router.delete("/:id", protect, deleteWorkspace);
router.post("/:id/members", protect, addMember);
router.put("/:id/roles", protect, updateMemberRole);
router.delete("/:id", protect, deleteWorkspace);

module.exports = router;
