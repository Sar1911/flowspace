const Workspace = require("../models/Workspace");
const User = require("../models/User");

// Helper to get IO
const getIO = (req) => req.app.get("socketio");

// @desc    Create a new workspace
// @route   POST /api/workspaces
exports.createWorkspace = async (req, res) => {
  try {
    const { name, description } = req.body;

    //Create the new workspace document
    const newWorkspace = new Workspace({
      name,
      description,
      owner: req.user._id,
      members: [{ user: req.user._id, role: "admin" }],
    });

    //Save it to DB
    await newWorkspace.save();

    //Perform a fresh query to get the populated version
    const populatedWorkspace = await Workspace.findById(newWorkspace._id)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    res.status(201).json(populatedWorkspace);
  } catch (error) {
    console.error("CREATE WORKSPACE ERROR:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all workspaces for logged in user
// @route   GET /api/workspaces
exports.getUserWorkspaces = async (req, res) => {
  try {
    // Find workspaces where the user is either the owner OR a member
    const workspaces = await Workspace.find({
      $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
    })
      .populate("owner", "name email") // Join user data for the owner
      .populate("members.user", "name email"); // Populate members too

    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a workspace
// @route   DELETE /api/workspaces/:id
exports.deleteWorkspace = async (req, res) => {
  try {
    const workspaceId = req.params.id; // Store the ID before deleting
    const workspace = await Workspace.findById(workspaceId);

    if (!workspace)
      return res.status(404).json({ message: "Workspace not found" });

    const io = req.app.get("socketio");

    // Emit to everyone in the workspace room
    io.to(`workspace:${workspaceId}`).emit("notification", {
      message: `The workspace "${workspace.name}" has been deleted.`,
      type: "error",
      deletedWorkspaceId: workspaceId, // Pass the ID so frontend can check it
    });

    // Delete the workspace
    await workspace.deleteOne();

    res.json({ message: "Workspace deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get members of a workspace (to use in Task Assignment dropdown)
exports.getWorkspaceMembers = async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id).populate(
      "members.user",
      "name email avatar",
    );
    res.json(workspace.members);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add Member to Workspace (Invite by Email)
exports.addMember = async (req, res) => {
  try {
    const { email } = req.body;
    const workspace = await Workspace.findById(req.params.id);
    const userToAdd = await User.findOne({ email });

    if (!userToAdd) return res.status(404).json({ message: "User not found" });

    const isMember = workspace.members.some(
      (m) => m.user.toString() === userToAdd._id.toString(),
    );
    if (isMember) return res.status(400).json({ message: "Already a member" });

    workspace.members.push({ user: userToAdd._id, role: "member" });
    await workspace.save();

    // --- REAL-TIME NOTIFICATION ---
    const io = getIO(req);
    // Notify the specific user they've been added
    io.to(`user:${userToAdd._id}`).emit("notification", {
      message: `You have been added to the workspace: ${workspace.name}`,
      type: "info",
      workspaceId: workspace._id, // This triggers fetchWorkspaces on their end
    });

    res.json({ message: "Member added" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//Update Member Role (Promote to Admin)
exports.updateMemberRole = async (req, res) => {
  try {
    const { userId, newRole } = req.body;
    const workspace = await Workspace.findById(req.params.id);

    const member = workspace.members.find((m) => m.user.toString() === userId);
    if (member) {
      member.role = newRole;
      await workspace.save();

      // --- REAL-TIME NOTIFICATION ---
      const io = getIO(req);
      // Notify the specific user about their role change
      io.to(`user:${userId}`).emit("notification", {
        message: `Your role in ${workspace.name} has been updated to ${newRole}`,
        type: "success",
      });

      // Also notify the whole workspace room so they see the badge change
      io.to(`workspace:${workspace._id}`).emit("notification", {
        message: `Member roles updated`,
        type: "info",
        workspaceId: workspace._id,
      });
    }
    res.json({ message: "Role updated" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
