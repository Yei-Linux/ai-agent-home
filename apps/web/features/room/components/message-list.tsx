import type { UIMessage } from "ai";

import { FAILURE_MESSAGE, NO_MESSAGES_TEXT } from "../constants";
import styles from "./message-list.module.css";
import { MessageItem } from "./message-item";

type MessageListProps = {
  messages: UIMessage[];
  agentName: string;
  responding: boolean;
  failed: boolean;
};

export function MessageList({ messages, agentName, responding, failed }: MessageListProps) {
  const showEmptyNotice = messages.length === 0 && !failed;

  return (
    <div
      className={styles.messages}
      role="log"
      aria-live="polite"
      aria-busy={responding}
      aria-label={`Messages with ${agentName}`}
    >
      {showEmptyNotice ? <p className={styles.empty}>{NO_MESSAGES_TEXT}</p> : null}
      <ul className={styles.list}>
        {messages.map((message) => (
          <MessageItem key={message.id} message={message} agentName={agentName} />
        ))}
      </ul>
      {failed ? <p className={styles.error}>{FAILURE_MESSAGE}</p> : null}
    </div>
  );
}
