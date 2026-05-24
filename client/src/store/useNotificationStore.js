import { create } from "zustand";

const useNotificationStore = create((set) => ({
  notifications: [],

  addNotification: (message, type = "info", duration = 5000) => {
    const id = Date.now();
    const notification = { id, message, type };

    set((state) => ({
      notifications: [...state.notifications, notification],
    }));

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        }));
      }, duration);
    }

    return id;
  },

  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  clearAll: () => {
    set({ notifications: [] });
  },
}));

export default useNotificationStore;
