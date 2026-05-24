import { useState } from "react";
import useWorkspaceStore from "../../store/useWorkspaceStore";
import useAuthStore from "../../store/useAuthStore";
import useNotificationStore from "../../store/useNotificationStore";
import { UserPlus, Shield, Trash2, X } from "lucide-react";

const WorkspaceSettings = ({ workspace, onClose }) => {
  // All hooks must come BEFORE any conditional return
  const { inviteMember, deleteWorkspace, updateRole } = useWorkspaceStore();
  const { user: currentUser } = useAuthStore();
  const { addNotification } = useNotificationStore();
  const [email, setEmail] = useState("");

  // Early return is now safe, hooks are already called above
  if (!workspace) return null;

  const getUserId = (user) => (typeof user === "string" ? user : user?._id);
  const getUserName = (user) =>
    typeof user === "string" ? "" : user?.name || "Unknown Member";
  const getUserEmail = (user) =>
    typeof user === "string" ? "" : user?.email || "";

  const currentUserId = currentUser?._id;
  const workspaceOwnerId = getUserId(workspace.owner);
  const currentMember = workspace.members?.find(
    (m) => getUserId(m.user) === currentUserId,
  );
  const isOwner = workspaceOwnerId === currentUserId;
  const isAdmin = isOwner || currentMember?.role === "admin";

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      await inviteMember(workspace._id, email);
      setEmail("");
      addNotification(`Invitation sent to ${email}`, "success", 5000);
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Failed to invite member";
      addNotification(errorMsg, "error", 5000);
    }
  };

  const handleUpdateRole = async (userId, currentRole, userName) => {
    try {
      const newRole = currentRole === "admin" ? "member" : "admin";
      await updateRole(workspace._id, userId, newRole);
      addNotification(
        `${userName} is now ${newRole === "admin" ? "an admin" : "a member"}`,
        "success",
        5000,
      );
    } catch (err) {
      addNotification("Failed to update role", "error", 5000);
    }
  };

  const handleDeleteWorkspace = async () => {
    try {
      const result = await deleteWorkspace(workspace._id);
      if (result) {
        addNotification("Workspace deleted successfully", "success", 5000);
      }
    } catch (err) {
      addNotification("Failed to delete workspace", "error", 5000);
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        border: "1px solid #eee",
        borderRadius: "12px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>Workspace Settings</h2>
        <X onClick={onClose} style={{ cursor: "pointer" }} />
      </div>

      {/* INVITE SECTION */}
      <form onSubmit={handleInvite} style={{ margin: "20px 0" }}>
        <label style={{ fontSize: "12px", fontWeight: "bold" }}>
          Invite Member
        </label>
        <div style={{ display: "flex", gap: "10px", marginTop: "5px" }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@example.com"
            style={{ flex: 1, padding: "8px" }}
          />
          <button
            type="submit"
            style={{
              background: "#0061ff",
              color: "white",
              padding: "5px 15px",
              borderRadius: "4px",
              cursor: "pointer",
              border: "none",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            <UserPlus size={16} />
          </button>
        </div>
      </form>

      {/* MEMBERS LIST */}
      <div style={{ marginTop: "30px" }}>
        <h4>Members</h4>
        {workspace.members?.map((m, idx) => {
          const memberId = getUserId(m.user);
          const isCurrentUser = memberId === currentUserId;
          const displayName = isCurrentUser
            ? currentUser.name
            : getUserName(m.user);
          const displayEmail = isCurrentUser
            ? currentUser.email
            : getUserEmail(m.user);

          return (
            <div
              key={memberId ?? `member-${idx}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 0",
                borderBottom: "1px solid #f9f9f9",
              }}
            >
              <div>
                <div>
                  {displayName}{" "}
                  <span style={{ fontSize: "10px", color: "#888" }}>
                    ({m.role})
                  </span>
                  {isCurrentUser && (
                    <span
                      style={{
                        marginLeft: "8px",
                        fontSize: "10px",
                        color: "#0061ff",
                        fontWeight: "600",
                      }}
                    >
                      (you)
                    </span>
                  )}
                </div>
                <div style={{ fontSize: "12px", color: "#888" }}>
                  {displayEmail}
                </div>
              </div>
              {isOwner && !isCurrentUser && (
                <button
                  onClick={() =>
                    handleUpdateRole(memberId, m.role, displayName)
                  }
                  style={{
                    fontSize: "11px",
                    background: "#f0f0f0",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    padding: "2px 8px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Shield size={14} />
                  {m.role === "admin" ? "Demote" : "Make Admin"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* DELETE SECTION */}
      {isAdmin && (
        <div
          style={{
            // marginTop: "50px",
            borderTop: "1px solid #ffebeb",
            paddingTop: "20px",
          }}
        >
          <h4 style={{ color: "red" }}>Danger Zone</h4>
          <button
            onClick={handleDeleteWorkspace}
            style={{
              background: "#fff",
              color: "red",
              border: "1px solid red",
              padding: "10px",
              borderRadius: "6px",
              marginTop: "10px",
              cursor: "pointer",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Trash2 size={16} /> Delete Workspace
          </button>
        </div>
      )}
    </div>
  );
};

export default WorkspaceSettings;
