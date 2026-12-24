"use client";

import type { Agent } from "../../../lib/api-types";
import { MAX_MESSAGE_LENGTH } from "../constants";
import { useMessageDraft } from "../hooks/use-message-draft";
import styles from "./message-form.module.css";

type MessageFormProps = {
  agent: Agent;
  responding: boolean;
  onSend: (text: string) => void;
};

export function MessageForm({ agent, responding, onSend }: MessageFormProps) {
  const { draft, setDraft, submit } = useMessageDraft({ responding, onSend });
  const inputId = `message-${agent.id}`;

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.label} htmlFor={inputId}>
        Message to {agent.name}
      </label>
      <textarea
        id={inputId}
        className={styles.input}
        rows={3}
        maxLength={MAX_MESSAGE_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" className={styles.send} disabled={responding}>
        Send
      </button>
    </form>
  );
}
