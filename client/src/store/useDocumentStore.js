import { create } from "zustand";
import API from "../api/axios";

const useDocumentStore = create((set) => ({
  documents: [],
  activeDocument: null,

  fetchDocuments: async (workspaceId) => {
    try {
      const res = await API.get(`/documents/${workspaceId}`);
      set({ documents: res.data });
    } catch (err) {
      console.error("Error fetching docs", err);
    }
  },

  setActiveDocument: (doc) => set({ activeDocument: doc }),

  addDocumentLocal: (doc) =>
    set((state) => {
      if (state.documents.find((d) => d._id === doc._id)) return state;
      return { documents: [...state.documents, doc] };
    }),

  updateDocumentLocal: (updatedDoc) =>
    set((state) => {
      const newDocs = state.documents.map((d) =>
        d._id === updatedDoc._id ? updatedDoc : d,
      );
      return {
        documents: newDocs,
        activeDocument:
          state.activeDocument?._id === updatedDoc._id
            ? updatedDoc
            : state.activeDocument,
      };
    }),

  // ✅ API call — socket handles other clients; we handle ourselves via local
  deleteDocument: async (documentId, socketId) => {
    try {
      await API.delete(`/documents/${documentId}`, { data: { socketId } });
      // Our own UI is updated via deleteDocumentLocal called right after
    } catch (err) {
      console.error("Error deleting document", err);
      throw err; // let the caller show an error if needed
    }
  },

  // ✅ Remove from list + clear activeDocument if it was the deleted one
  deleteDocumentLocal: (documentId) =>
    set((state) => ({
      documents: state.documents.filter((d) => d._id !== documentId),
      activeDocument:
        state.activeDocument?._id === documentId ? null : state.activeDocument,
    })),
}));

export default useDocumentStore;
