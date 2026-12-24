import type { UIMessage } from "ai";

import { authorName, messageText } from "../helpers";
import styles from "./message-item.module.css";

type MessageItemProps = {
  message: UIMessage;
  agentName: string;
};

export function MessageItem({ message, agentName }: MessageItemProps) {
  const fromUser = message.role === "user";

  return (
    <li className={fromUser ? styles.user : styles.assistant}>
      <span className={styles.author}>{authorName(message, agentName)}</span>
      <p className={styles.text}>{messageText(message)}</p>
    </li>
  );
}
