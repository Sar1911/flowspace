import { useState } from "react";
import styles from "./TaskCard.module.css";
import { Trash2 } from "lucide-react";
import useTaskStore from "../../store/useTaskStore";

// Inline confirmation dialog
const DeleteConfirm = ({ onConfirm, onCancel }) => (
  <div className={styles.deleteConfirm}>
    <p className={styles.deleteConfirmText}>Delete this card?</p>
    <div className={styles.deleteConfirmActions}>
      <button className={styles.deleteCancelBtn} onClick={onCancel}>
        Cancel
      </button>
      <button className={styles.deleteConfirmBtn} onClick={onConfirm}>
        Delete
      </button>
    </div>
  </div>
);

const TaskCard = ({ task, onMove }) => {
  const [confirming, setConfirming] = useState(false);
  const deleteTask = useTaskStore((state) => state.deleteTask);

  const nextStatus = {
    "To Do": "In Progress",
    "In Progress": "Done",
    Done: "To Do",
  };

  return (
    <div className={styles.card}>
      {confirming ? (
        <DeleteConfirm
          onConfirm={() => {
            setConfirming(false);
            deleteTask(task._id);
          }}
          onCancel={() => setConfirming(false)}
        />
      ) : (
        <>
          <div className={styles.header}>
            <div className={styles.title}>{task.title}</div>
            <Trash2
              size={14}
              className={styles.deleteIcon}
              onClick={() => setConfirming(true)}
            />
          </div>
          <div className={styles.footer}>
            <span className={`${styles.priority} ${styles[task.priority]}`}>
              {task.priority}
            </span>
            <button
              className={styles.moveBtn}
              onClick={() => onMove(task._id, nextStatus[task.status])}
            >
              Move →
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default TaskCard;
