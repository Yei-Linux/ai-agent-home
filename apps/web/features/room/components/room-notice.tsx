import {
  NO_ROOM_COMMAND,
  NO_ROOM_TEXT,
  NO_ROOM_TEXT_END,
  NOTICE_HEADING,
  ROOM_UNAVAILABLE_TEXT,
} from "../constants";
import styles from "./room-notice.module.css";

type RoomNoticeProps = { kind: "empty" | "unavailable" };

export function RoomNotice({ kind }: RoomNoticeProps) {
  const noRoom = kind === "empty";

  return (
    <main className={styles.notice}>
      <h1>{NOTICE_HEADING}</h1>
      {noRoom ? (
        <p>
          {NO_ROOM_TEXT} <code>{NO_ROOM_COMMAND}</code> {NO_ROOM_TEXT_END}
        </p>
      ) : (
        <p role="alert">{ROOM_UNAVAILABLE_TEXT}</p>
      )}
    </main>
  );
}
