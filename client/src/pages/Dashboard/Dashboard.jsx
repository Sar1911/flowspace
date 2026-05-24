import { useEffect, useState } from "react";
import useWorkspaceStore from "../../store/useWorkspaceStore";
import useAuthStore from "../../store/useAuthStore";
import useBoardStore from "../../store/useBoardStore";
import useDocumentStore from "../../store/useDocumentStore";
import useNotificationStore from "../../store/useNotificationStore";
import API from "../../api/axios";
import socket from "../../api/socket";
import styles from "./Dashboard.module.css";
import {
  Layout,
  Plus,
  FileText,
  ChevronRight,
  Menu,
  X,
  Settings,
  Trash2,
} from "lucide-react";
import BoardView from "./BoardView";
import DocumentView from "./DocumentView";
import WorkspaceSettings from "./WorkspaceSettings";
import Notifications from "../../components/Notifications";

const WorkspaceOverview = ({ workspace }) => (
  <div>
    <div className={styles.breadcrumb}>
      <span>{workspace.name}</span>
      <ChevronRight size={14} />
      <span style={{ color: "#111", fontWeight: "600" }}>Overview</span>
    </div>
    <h1>{workspace.name}</h1>
    <p className={styles.description}>
      {workspace.description ||
        "Welcome to your workspace. Start by creating a board for tasks or a document for notes."}
    </p>
    <div className={styles.gettingStarted}>
      <h3>Next Steps</h3>
      <ul>
        <li>📋 Create a Kanban board for your project</li>
        <li>📝 Write down meeting notes or documentation</li>
        <li>⚡ Real-time sync is active for this workspace</li>
      </ul>
    </div>
  </div>
);

// ── Reusable modal ────────────────────────────────────────────────────────────
const Modal = ({
  title,
  onClose,
  onConfirm,
  confirmLabel = "Create",
  confirmDanger = false,
  children,
}) => (
  <div className={styles.modalOverlay} onClick={onClose}>
    <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
      <div className={styles.modalHeader}>
        <h3>{title}</h3>
        <button
          className={styles.modalCloseBtn}
          onClick={onClose}
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>
      {children}
      <div className={styles.modalActions}>
        <button className={styles.secondaryBtn} onClick={onClose}>
          Cancel
        </button>
        <button
          className={confirmDanger ? styles.dangerBtn : styles.primaryBtn}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { logout, user } = useAuthStore();

  const {
    workspaces,
    activeWorkspace,
    fetchWorkspaces,
    setActiveWorkspace,
    addWorkspace,
  } = useWorkspaceStore();

  const { boards, fetchBoards, setActiveBoard, addBoard, activeBoard } =
    useBoardStore();

  const {
    documents,
    fetchDocuments,
    setActiveDocument,
    addDocumentLocal,
    activeDocument,
    updateDocumentLocal,
    deleteDocument,
    deleteDocumentLocal,
  } = useDocumentStore();

  const addNotification = useNotificationStore(
    (state) => state.addNotification,
  );

  // ── UI state ────────────────────────────────────────────────────────────────
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSettingsMode, setIsSettingsMode] = useState(false);

  const [wsModal, setWsModal] = useState(false);
  const [wsName, setWsName] = useState("");

  const [boardModal, setBoardModal] = useState(false);
  const [boardName, setBoardName] = useState("");

  const [docModal, setDocModal] = useState(false);
  const [docTitle, setDocTitle] = useState("");

  const [cardModal, setCardModal] = useState(null);
  const [cardTitle, setCardTitle] = useState("");

  // Delete doc confirmation modal — holds the doc to delete
  const [deleteDocModal, setDeleteDocModal] = useState(null); // null | { _id, title }

  // ── Effects ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspace) {
      fetchBoards(activeWorkspace._id);
      fetchDocuments(activeWorkspace._id);
      setActiveBoard(null);
      setActiveDocument(null);
      setIsSettingsMode(false);
    } else {
      setIsSettingsMode(false);
    }
  }, [
    activeWorkspace,
    fetchBoards,
    fetchDocuments,
    setActiveBoard,
    setActiveDocument,
  ]);

  useEffect(() => {
    if (!user?._id) return;
    socket.emit("joinUser", user._id);
    return () => socket.emit("leaveUser", user._id);
  }, [user]);

  useEffect(() => {
    if (!workspaces.length) return;
    workspaces.forEach((ws) => socket.emit("joinWorkspace", ws._id));
  }, [workspaces]);

  useEffect(() => {
    const handleSocketNotification = (payload) => {
      if (!payload?.message) return;
      addNotification(payload.message, payload.type || "info", 5000);
      if (payload.deletedWorkspaceId) {
        if (activeWorkspace?._id === payload.deletedWorkspaceId) {
          setActiveWorkspace(null);
          setActiveBoard(null);
          setActiveDocument(null);
        }
        fetchWorkspaces();
      } else if (payload.workspaceId) {
        fetchWorkspaces();
      }
    };
    socket.on("notification", handleSocketNotification);
    return () => socket.off("notification", handleSocketNotification);
  }, [
    addNotification,
    fetchWorkspaces,
    activeWorkspace,
    setActiveWorkspace,
    setActiveBoard,
    setActiveDocument,
  ]);

  useEffect(() => {
    const handleBoardCreated = (newBoard) => {
      const currentActiveWs = useWorkspaceStore.getState().activeWorkspace;
      const currentBoards = useBoardStore.getState().boards;
      if (currentActiveWs?._id === newBoard.workspace) {
        const exists = currentBoards.some((b) => b._id === newBoard._id);
        if (!exists) useBoardStore.getState().addBoardLocal(newBoard);
      }
    };
    const handleDocumentCreated = (newDoc) => {
      const currentActiveWs = useWorkspaceStore.getState().activeWorkspace;
      const currentDocs = useDocumentStore.getState().documents;
      if (currentActiveWs?._id === newDoc.workspace) {
        const exists = currentDocs.some((d) => d._id === newDoc._id);
        if (!exists) useDocumentStore.getState().addDocumentLocal(newDoc);
      }
    };
    socket.on("boardCreated", handleBoardCreated);
    socket.on("documentCreated", handleDocumentCreated);
    return () => {
      socket.off("boardCreated", handleBoardCreated);
      socket.off("documentCreated", handleDocumentCreated);
    };
  }, []);

  useEffect(() => {
    const handleDocumentUpdated = (updatedDoc) =>
      updateDocumentLocal(updatedDoc);
    socket.on("documentUpdated", handleDocumentUpdated);
    return () => socket.off("documentUpdated", handleDocumentUpdated);
  }, [updateDocumentLocal]);

  // Listen for remote document deletions (other users' actions via socket)
  useEffect(() => {
    const handleDocumentDeleted = ({ documentId }) => {
      useDocumentStore.getState().deleteDocumentLocal(documentId);
    };
    socket.on("documentDeleted", handleDocumentDeleted);
    return () => socket.off("documentDeleted", handleDocumentDeleted);
  }, []);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleCreateWorkspace = async () => {
    if (!wsName.trim()) return;
    try {
      const res = await API.post("/workspaces", { name: wsName.trim() });
      await fetchWorkspaces(res.data._id);
      setWsName("");
      setWsModal(false);
    } catch {
      alert("Failed to create workspace");
    }
  };

  const handleCreateBoard = async () => {
    if (!boardName.trim()) return;
    try {
      const res = await API.post("/boards", {
        name: boardName.trim(),
        workspaceId: activeWorkspace._id,
        socketId: socket.id,
      });
      addBoard(res.data);
      setActiveBoard(res.data);
      setActiveDocument(null);
      setBoardName("");
      setBoardModal(false);
    } catch {
      alert("Error creating board");
    }
  };

  const handleCreateDocument = async () => {
    if (!docTitle.trim()) return;
    try {
      const res = await API.post("/documents", {
        title: docTitle.trim(),
        workspaceId: activeWorkspace._id,
        socketId: socket.id,
      });
      addDocumentLocal(res.data);
      setActiveDocument(res.data);
      setActiveBoard(null);
      setDocTitle("");
      setDocModal(false);
    } catch {
      alert("Error creating document");
    }
  };

  const handleAddCard = async () => {
    if (!cardTitle.trim() || !cardModal) return;
    await cardModal.onAdd(cardTitle.trim());
    setCardTitle("");
    setCardModal(null);
  };

  // Confirm and execute document deletion
  const handleDeleteDocument = async () => {
    if (!deleteDocModal) return;
    try {
      await deleteDocument(deleteDocModal._id, socket.id);
      deleteDocumentLocal(deleteDocModal._id);
      addNotification(`"${deleteDocModal.title}" deleted`, "success", 4000);
    } catch {
      addNotification("Failed to delete document", "error", 4000);
    } finally {
      setDeleteDocModal(null);
    }
  };

  return (
    <div className={styles.layout}>
      <Notifications />

      {/* SIDEBAR */}
      <aside
        className={
          sidebarOpen
            ? `${styles.sidebar} ${styles.sidebarOpen}`
            : styles.sidebar
        }
      >
        <div className={styles.mobileCloseWrap}>
          <button
            className={styles.mobileCloseBtn}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            fontWeight: "bold",
            marginBottom: "20px",
            paddingLeft: "10px",
          }}
        >
          {user?.name}'s FlowSpace
        </div>

        {/* Workspaces */}
        <div className={styles.navHeader}>
          <p className={styles.sectionTitle}>Workspaces</p>
          <Plus
            size={20}
            className={styles.iconBtn}
            onClick={() => {
              setWsName("");
              setWsModal(true);
              setSidebarOpen(false);
            }}
          />
        </div>

        {workspaces.map((ws) => (
          <div
            key={ws._id}
            className={`${styles.workspaceItem} ${activeWorkspace?._id === ws._id ? styles.activeWorkspace : ""}`}
            onClick={() => {
              setActiveWorkspace(ws);
              setSidebarOpen(false);
            }}
          >
            # {ws.name}
          </div>
        ))}

        {/* Boards & Documents */}
        {activeWorkspace && (
          <div style={{ marginTop: "8px" }}>
            <div className={styles.navHeader}>
              <p className={styles.sectionTitle}>Boards</p>
              <Plus
                size={20}
                className={styles.iconBtn}
                onClick={() => {
                  setBoardName("");
                  setBoardModal(true);
                  setSidebarOpen(false);
                }}
              />
            </div>
            {boards.map((board) => (
              <div
                key={board._id}
                className={`${styles.workspaceItem} ${activeBoard?._id === board._id ? styles.activeWorkspace : ""}`}
                onClick={() => {
                  setActiveBoard(board);
                  setActiveDocument(null);
                  setSidebarOpen(false);
                }}
              >
                <Layout size={14} style={{ marginRight: "8px" }} />
                {board.name}
              </div>
            ))}

            <div className={styles.navHeader} style={{ marginTop: "8px" }}>
              <p className={styles.sectionTitle}>Documents</p>
              <Plus
                size={20}
                className={styles.iconBtn}
                onClick={() => {
                  setDocTitle("");
                  setDocModal(true);
                  setSidebarOpen(false);
                }}
              />
            </div>

            {/* Doc items with hover-revealed delete button */}
            {documents.map((doc) => (
              <div
                key={doc._id}
                className={`${styles.workspaceItem} ${styles.docItem} ${activeDocument?._id === doc._id ? styles.activeWorkspace : ""}`}
                onClick={() => {
                  setActiveDocument(doc);
                  setActiveBoard(null);
                  setSidebarOpen(false);
                }}
              >
                <FileText
                  size={14}
                  style={{ marginRight: "8px", flexShrink: 0 }}
                />
                <span className={styles.docItemTitle}>{doc.title}</span>
                <button
                  className={styles.docDeleteBtn}
                  aria-label={`Delete ${doc.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteDocModal(doc);
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => {
            logout();
            setSidebarOpen(false);
          }}
          className={styles.logoutBtn}
        >
          Logout
        </button>
      </aside>

      {sidebarOpen && (
        <div
          className={styles.mobileOverlay}
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* MAIN */}
      <main className={styles.main}>
        <div className={styles.topBar}>
          <button
            className={styles.mobileMenuBtn}
            onClick={() => setSidebarOpen((s) => !s)}
            aria-label="Toggle menu"
          >
            <Menu size={18} />
          </button>
          {activeWorkspace && (
            <button
              className={`${styles.settingsBtn} ${isSettingsMode ? styles.settingsBtnActive : ""}`}
              onClick={() => setIsSettingsMode((p) => !p)}
              type="button"
            >
              <Settings size={16} style={{ marginRight: "8px" }} />
              {isSettingsMode ? "Close Settings" : "Settings"}
            </button>
          )}
        </div>

        {/* Settings panel slides in and pushes content down */}
        <div
          className={`${styles.settingsPanel} ${isSettingsMode ? styles.settingsPanelOpen : ""}`}
        >
          <WorkspaceSettings
            workspace={activeWorkspace}
            onClose={() => setIsSettingsMode(false)}
          />
        </div>

        <div className={styles.mainContent}>
          {activeBoard ? (
            <BoardView
              board={activeBoard}
              onAddCard={(status, onAdd) => {
                setCardTitle("");
                setCardModal({ status, onAdd });
              }}
            />
          ) : activeDocument ? (
            <DocumentView
              doc={activeDocument}
              onDelete={() => setDeleteDocModal(activeDocument)}
            />
          ) : activeWorkspace ? (
            <WorkspaceOverview workspace={activeWorkspace} />
          ) : (
            <div className={styles.welcomeState}>
              <h2>Welcome to FlowSpace</h2>
              <p>Select a workspace from the sidebar to get started.</p>
            </div>
          )}
        </div>
      </main>

      {/* ── Modals ── */}

      {wsModal && (
        <Modal
          title="New Workspace"
          onClose={() => setWsModal(false)}
          onConfirm={handleCreateWorkspace}
          confirmLabel="Create"
        >
          <input
            className={styles.modalInput}
            placeholder="Workspace name"
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateWorkspace()}
            autoFocus
          />
        </Modal>
      )}

      {boardModal && (
        <Modal
          title="New Board"
          onClose={() => setBoardModal(false)}
          onConfirm={handleCreateBoard}
          confirmLabel="Create"
        >
          <input
            className={styles.modalInput}
            placeholder="Board name"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateBoard()}
            autoFocus
          />
        </Modal>
      )}

      {docModal && (
        <Modal
          title="New Document"
          onClose={() => setDocModal(false)}
          onConfirm={handleCreateDocument}
          confirmLabel="Create"
        >
          <input
            className={styles.modalInput}
            placeholder="Document title"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreateDocument()}
            autoFocus
          />
        </Modal>
      )}

      {cardModal && (
        <Modal
          title={`Add card to "${cardModal.status}"`}
          onClose={() => setCardModal(null)}
          onConfirm={handleAddCard}
          confirmLabel="Add card"
        >
          <input
            className={styles.modalInput}
            placeholder="Card title"
            value={cardTitle}
            onChange={(e) => setCardTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddCard()}
            autoFocus
          />
        </Modal>
      )}

      {/* Delete document confirmation modal */}
      {deleteDocModal && (
        <Modal
          title="Delete Document"
          onClose={() => setDeleteDocModal(null)}
          onConfirm={handleDeleteDocument}
          confirmLabel="Delete"
          confirmDanger
        >
          <p
            style={{
              margin: "0 0 20px",
              color: "#555",
              fontSize: "14px",
              lineHeight: "1.5",
            }}
          >
            Are you sure you want to delete{" "}
            <strong>"{deleteDocModal.title}"</strong>? This action cannot be
            undone.
          </p>
        </Modal>
      )}
    </div>
  );
};

export default Dashboard;
