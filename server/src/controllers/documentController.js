const Document = require("../models/Document");

exports.createDocument = async (req, res) => {
  try {
    const { title, workspaceId, socketId } = req.body;
    const doc = await Document.create({
      title,
      workspace: workspaceId,
      lastEditedBy: req.user._id,
    });

    const io = req.app.get("socketio");

    if (socketId) {
      io.to(`workspace:${workspaceId}`)
        .except(socketId)
        .emit("documentCreated", doc);
    } else {
      io.to(`workspace:${workspaceId}`).emit("documentCreated", doc);
    }

    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateDocument = async (req, res) => {
  try {
    const { title, content, socketId } = req.body;

    // Only update fields that were actually sent in the request body
    const updateData = { lastEditedBy: req.user._id };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;

    const doc = await Document.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    const io = req.app.get("socketio");
    const roomId = doc._id.toString();
    const workspaceRoom = `workspace:${doc.workspace.toString()}`;

    if (socketId) {
      io.to(roomId)
        .to(workspaceRoom)
        .except(socketId)
        .emit("documentUpdated", doc);
    } else {
      io.to(roomId).to(workspaceRoom).emit("documentUpdated", doc);
    }

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteDocument = async (req, res) => {
  try {
    const { socketId } = req.body;

    const doc = await Document.findByIdAndDelete(req.params.id);

    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    const io = req.app.get("socketio");
    // Broadcast to anyone viewing this document's room AND the workspace sidebar
    const roomId = doc._id.toString();
    const workspaceRoom = `workspace:${doc.workspace.toString()}`;

    const payload = {
      documentId: doc._id.toString(),
      workspaceId: doc.workspace.toString(),
    };

    if (socketId) {
      io.to(roomId)
        .to(workspaceRoom)
        .except(socketId)
        .emit("documentDeleted", payload);
    } else {
      io.to(roomId).to(workspaceRoom).emit("documentDeleted", payload);
    }

    res.json({ message: "Document deleted", ...payload });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getWorkspaceDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ workspace: req.params.workspaceId });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
