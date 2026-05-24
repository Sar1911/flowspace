import { create } from "zustand";
import API from "../api/axios";

const useBoardStore = create((set) => ({
  boards: [],
  activeBoard: null,

  fetchBoards: async (workspaceId) => {
    try {
      const res = await API.get(`/boards/${workspaceId}`);
      set({ boards: res.data });
    } catch (err) {
      console.error("Error fetching boards", err);
    }
  },

  setActiveBoard: (board) => set({ activeBoard: board }),

  addBoard: (board) =>
    set((state) => ({
      boards: [...state.boards, board],
    })),

  // addBoardLocal: (board) =>
  //   set((state) => ({
  //     boards: [...state.boards, board],
  //   })),
  addBoardLocal: (board) =>
    set((state) => {
      // Check if it already exists in the array
      if (state.boards.find((b) => b._id === board._id)) return state;
      return { boards: [...state.boards, board] };
    }),
}));

export default useBoardStore;
