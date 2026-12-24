import { AGENTS_HEADING, AGENTS_HEADING_ID } from "../constants";
import styles from "./agent-roster.module.css";
import { AgentList } from "./agent-list";

type AgentRosterProps = Parameters<typeof AgentList>[0];

export function AgentRoster(listProps: AgentRosterProps) {
  return (
    <section aria-labelledby={AGENTS_HEADING_ID}>
      <h2 id={AGENTS_HEADING_ID} className={styles.heading}>
        {AGENTS_HEADING}
      </h2>
      <AgentList {...listProps} />
    </section>
  );
}
