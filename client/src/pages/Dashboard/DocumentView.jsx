import { useEffect, useCallback, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import styles from "./DocumentView.module.css";
import useDocumentStore from "../../store/useDocumentStore";
import API from "../../api/axios";
import socket from "../../api/socket";
import { Trash2 } from "lucide-react";

// onDelete is provided by Dashboard — it opens the confirmation modal there
const DocumentView = ({ doc, onDelete }) => {
  const { updateDocumentLocal } = useDocumentStore();

  const [title, setTitle] = useState(doc.title);
  const titleFocusedRef = useRef(false);
  const saveTimeoutRef = useRef(null);
  const titleSaveTimeoutRef = useRef(null);
  const docIdRef = useRef(doc._id);

  const lastSavedTitleRef = useRef(doc.title);

  useEffect(() => {
    docIdRef.current = doc._id;
  }, [doc._id]);

  useEffect(() => {
    if (!titleFocusedRef.current) {
      setTitle(doc.title);
    }
  }, [doc.title]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Start writing..." }),
    ],
    content: doc.content || "",
  });

  const editorRef = useRef(null);
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // ── Content save (debounced) ───────────────────────────────────────────────
  const handleContentSave = useCallback(
    (content) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await API.put(`/documents/${docIdRef.current}`, {
            content,
            socketId: socket.id,
          });
          updateDocumentLocal(res.data);
        } catch (err) {
          console.error("Content save failed", err);
        }
      }, 500);
    },
    [updateDocumentLocal],
  );

  useEffect(() => {
    if (!editor) return;
    const onUpdate = ({ editor: ed }) => handleContentSave(ed.getHTML());
    editor.on("update", onUpdate);
    return () => editor.off("update", onUpdate);
  }, [editor, handleContentSave]);

  // ── Title save (debounced while typing) ────────────────────────────────────
  const handleTitleChange = useCallback(
    (newTitle) => {
      setTitle(newTitle);
      if (titleSaveTimeoutRef.current)
        clearTimeout(titleSaveTimeoutRef.current);
      titleSaveTimeoutRef.current = setTimeout(async () => {
        try {
          lastSavedTitleRef.current = newTitle;
          const res = await API.put(`/documents/${docIdRef.current}`, {
            title: newTitle,
            socketId: socket.id,
          });
          updateDocumentLocal(res.data);
        } catch (err) {
          console.error("Title save failed", err);
        }
      }, 500);
    },
    [updateDocumentLocal],
  );

  // ── Title flush on blur ────────────────────────────────────────────────────
  const handleTitleBlur = useCallback(
    (newTitle) => {
      titleFocusedRef.current = false;
      if (titleSaveTimeoutRef.current) {
        clearTimeout(titleSaveTimeoutRef.current);
        titleSaveTimeoutRef.current = null;
      }
      lastSavedTitleRef.current = newTitle;
      API.put(`/documents/${docIdRef.current}`, {
        title: newTitle,
        socketId: socket.id,
      })
        .then((res) => updateDocumentLocal(res.data))
        .catch((err) => console.error("Title save failed", err));
    },
    [updateDocumentLocal],
  );

  // ── Socket: join room and handle remote updates / deletion ─────────────────
  useEffect(() => {
    if (!doc?._id) return;

    socket.emit("joinDocument", doc._id);

    const handleRemoteUpdate = (updatedDoc) => {
      updateDocumentLocal(updatedDoc);

      if (updatedDoc.title !== undefined) {
        const isOurOwnEcho =
          titleFocusedRef.current &&
          updatedDoc.title === lastSavedTitleRef.current;
        if (!isOurOwnEcho) {
          setTitle(updatedDoc.title);
        }
      }

      const ed = editorRef.current;
      if (!ed || updatedDoc.content === undefined) return;
      if (updatedDoc.content === ed.getHTML()) return;

      if (!ed.isFocused) {
        ed.commands.setContent(updatedDoc.content, false);
      } else {
        const { from, to } = ed.state.selection;
        ed.commands.setContent(updatedDoc.content, false);
        const newDocSize = ed.state.doc.content.size;
        ed.commands.setTextSelection({
          from: Math.min(from, newDocSize),
          to: Math.min(to, newDocSize),
        });
      }
    };

    // If someone else deletes the document we're viewing, close it gracefully
    const handleRemoteDelete = ({ documentId }) => {
      if (documentId === docIdRef.current) {
        useDocumentStore.getState().deleteDocumentLocal(documentId);
        // deleteDocumentLocal already sets activeDocument to null,
        // which unmounts this component via Dashboard's conditional render
      }
    };

    socket.on("documentUpdated", handleRemoteUpdate);
    socket.on("documentDeleted", handleRemoteDelete);

    return () => {
      socket.emit("leaveRoom", doc._id);
      socket.off("documentUpdated", handleRemoteUpdate);
      socket.off("documentDeleted", handleRemoteDelete);
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (titleSaveTimeoutRef.current)
        clearTimeout(titleSaveTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc._id, updateDocumentLocal]);

  if (!editor) return null;

  return (
    <div className={styles.editorContainer}>
      {/* Doc toolbar: delete button sits top-right of the editor area */}
      <div className={styles.docToolbar}>
        <button
          className={styles.deleteDocBtn}
          onClick={onDelete}
          aria-label="Delete document"
          title="Delete document"
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>

      <input
        className={styles.titleInput}
        value={title}
        onChange={(e) => handleTitleChange(e.target.value)}
        onFocus={() => {
          titleFocusedRef.current = true;
        }}
        onBlur={(e) => handleTitleBlur(e.target.value)}
        placeholder="Untitled"
      />
      <EditorContent editor={editor} className={styles.editorBody} />
    </div>
  );
};

export default DocumentView;
