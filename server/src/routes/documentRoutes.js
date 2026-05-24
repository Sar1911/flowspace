const express = require("express");
const router = express.Router();
const {
  createDocument,
  updateDocument,
  getWorkspaceDocuments,
  deleteDocument,
} = require("../controllers/documentController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", createDocument);
router.get("/:workspaceId", getWorkspaceDocuments);
router.put("/:id", updateDocument);
router.delete("/:id", protect, deleteDocument);

module.exports = router;
