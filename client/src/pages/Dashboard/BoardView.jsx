import { useEffect } from "react";
import useTaskStore from "../../store/useTaskStore";
import TaskCard from "./TaskCard";
import styles from "./BoardView.module.css";
import { Plus } from "lucide-react";
import socket from "../../api/socket";

// onAddCard is provided by Dashboard so the modal lives at the top level
const BoardView = ({ board, onAddCard }) => {
  const {
    tasks,
    fetchTasks,
    clearTasks,
    addTask,
    updateTask,
    addTaskLocal,
    updateTaskLocal,
    deleteTaskLocal,
  } = useTaskStore();

  const columns = ["To Do", "In Progress", "Done"];

  useEffect(() => {
    if (!board?._id) return;

    // Clear stale tasks immediately so previous board's cards
    // never flash while the new fetch is in flight
    clearTasks();

    fetchTasks(board._id);
    socket.emit("joinBoard", board._id);

    const handleTaskUpdated = (updatedTask) => updateTaskLocal(updatedTask);
    const handleTaskCreated = (newTask) => addTaskLocal(newTask);
    const handleTaskDeleted = (taskId) => deleteTaskLocal(taskId);

    socket.on("taskUpdated", handleTaskUpdated);
    socket.on("taskCreated", handleTaskCreated);
    socket.on("taskDeleted", handleTaskDeleted);

    return () => {
      socket.off("taskUpdated", handleTaskUpdated);
      socket.off("taskCreated", handleTaskCreated);
      socket.off("taskDeleted", handleTaskDeleted);
    };
  }, [
    board?._id,
    fetchTasks,
    clearTasks,
    addTaskLocal,
    updateTaskLocal,
    deleteTaskLocal,
  ]);

  const handleAddTask = (status) => {
    // Lift the modal open request to Dashboard, passing the status
    // and the actual async add function as a callback
    onAddCard(status, async (title) => {
      await addTask({ title, status, boardId: board._id, priority: "Medium" });
    });
  };

  const handleMoveTask = (taskId, newStatus) => {
    updateTask(taskId, { status: newStatus });
  };

  return (
    <div>
      <h2 style={{ marginBottom: "20px" }}>{board.name}</h2>
      <div className={styles.boardContainer}>
        {columns.map((col) => (
          <div key={col} className={styles.column}>
            <div className={styles.columnTitle}>{col}</div>
            <div style={{ flex: 1, minHeight: "10px" }}>
              {tasks
                .filter((t) => t.status === col)
                .map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    onMove={handleMoveTask}
                  />
                ))}
            </div>
            <button
              className={styles.addTaskBtn}
              onClick={() => handleAddTask(col)}
            >
              <Plus size={14} style={{ marginRight: "5px" }} />
              Add a card
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BoardView;
