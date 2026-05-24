import { create } from "zustand";
import API from "../api/axios";

const useWorkspaceStore = create((set, get) => ({
  workspaces: [],
  activeWorkspace: null,

  fetchWorkspaces: async (selectedWorkspaceId = null) => {
    try {
      const res = await API.get("/workspaces");
      const workspaces = res.data || [];
      const activeWorkspaceId =
        selectedWorkspaceId ||
        get().activeWorkspace?._id ||
        (workspaces.length > 0 ? workspaces[0]._id : null);

      set({
        workspaces,
        activeWorkspace: activeWorkspaceId
          ? workspaces.find((ws) => ws._id === activeWorkspaceId) || null
          : null,
      });
    } catch (err) {
      console.error("Error fetching workspaces", err);
    }
  },

  setActiveWorkspace: (workspace) => set({ activeWorkspace: workspace }),

  addWorkspace: (workspace) =>
    set((state) => ({
      workspaces: [...state.workspaces, workspace],
      activeWorkspace: workspace,
    })),

  inviteMember: async (workspaceId, email) => {
    try {
      const res = await API.post(`/workspaces/${workspaceId}/members`, {
        email,
      });
      // Refresh workspaces after inviting to see new member
      const refresh = await API.get("/workspaces");
      set((state) => {
        const updatedWorkspaces = refresh.data;
        const updatedActive =
          state.activeWorkspace?._id === workspaceId
            ? updatedWorkspaces.find((ws) => ws._id === workspaceId)
            : state.activeWorkspace;
        return {
          workspaces: updatedWorkspaces,
          activeWorkspace: updatedActive,
        };
      });
      return res.data;
    } catch (err) {
      throw err; // Let the component handle the error message
    }
  },

  updateRole: async (workspaceId, userId, newRole) => {
    try {
      await API.put(`/workspaces/${workspaceId}/roles`, { userId, newRole });
      // Refresh workspaces to see updated roles
      const refresh = await API.get("/workspaces");
      set((state) => {
        const updatedWorkspaces = refresh.data;
        const updatedActive =
          state.activeWorkspace?._id === workspaceId
            ? updatedWorkspaces.find((ws) => ws._id === workspaceId)
            : state.activeWorkspace;
        return {
          workspaces: updatedWorkspaces,
          activeWorkspace: updatedActive,
        };
      });
    } catch (err) {
      throw err; // Let the component handle the error message
    }
  },

  deleteWorkspace: async (id) => {
    if (
      !window.confirm(
        "Delete this workspace and all its data? This cannot be undone.",
      )
    )
      return;
    try {
      await API.delete(`/workspaces/${id}`);
      set((state) => ({
        workspaces: state.workspaces.filter((ws) => ws._id !== id),
        activeWorkspace: null,
      }));
      return true; // Return true to signal success
    } catch (err) {
      throw err; // Let the component handle the error message
    }
  },
}));

export default useWorkspaceStore;
