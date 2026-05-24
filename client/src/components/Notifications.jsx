import useNotificationStore from "../store/useNotificationStore";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";
import styles from "./Notifications.module.css";

const Notifications = () => {
  const { notifications, removeNotification } = useNotificationStore();

  const getIcon = (type) => {
    switch (type) {
      case "success":
        return <CheckCircle size={18} />;
      case "error":
        return <AlertCircle size={18} />;
      case "info":
      default:
        return <Info size={18} />;
    }
  };

  return (
    <div className={styles.container}>
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`${styles.notification} ${styles[notification.type]}`}
        >
          <div className={styles.content}>
            <div className={styles.icon}>{getIcon(notification.type)}</div>
            <p className={styles.message}>{notification.message}</p>
          </div>
          <button
            className={styles.closeBtn}
            onClick={() => removeNotification(notification.id)}
            aria-label="Close notification"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Notifications;
