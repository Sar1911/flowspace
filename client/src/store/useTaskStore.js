import { create } from "zustand";
import API from "../api/axios";

const useTaskStore = create((set) => ({
  tasks: [],

  // ✅ Call this before fetching new board tasks to prevent stale flash
  clearTasks: () => set({ tasks: [] }),

  fetchTasks: async (boardId) => {
    try {
      const res = await API.get(`/boards/${boardId}/tasks`);
      set({ tasks: res.data });
    } catch (err) {
      console.error("Error fetching tasks", err);
    }
  },

  addTask: async (taskData) => {
    try {
      await API.post("/boards/tasks", taskData);
      // We don't need to 'set' here because the Socket will
      // emit 'taskCreated' and handle it for us!
    } catch (err) {
      alert("Error adding task");
    }
  },

  updateTask: async (taskId, updateData) => {
    try {
      await API.put(`/boards/tasks/${taskId}`, updateData);
      // Again, Socket will emit 'taskUpdated' to sync the UI
    } catch (err) {
      console.error("Error updating task", err);
    }
  },

  // ✅ DELETE TASK
  deleteTask: async (taskId) => {
    try {
      await API.delete(`/boards/tasks/${taskId}`);
      // Socket will handle UI sync
    } catch (err) {
      console.error("Error deleting task", err);
    }
  },

  // --- SOCKET HELPERS ---
  addTaskLocal: (task) =>
    set((state) => ({
      tasks: [...state.tasks, task],
    })),

  updateTaskLocal: (updatedTask) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t._id === updatedTask._id ? updatedTask : t,
      ),
    })),

  // ✅ REMOVE TASK LOCALLY
  deleteTaskLocal: (taskId) =>
    set((state) => ({
      tasks: state.tasks.filter((t) => t._id !== taskId),
    })),
}));

export default useTaskStore;
