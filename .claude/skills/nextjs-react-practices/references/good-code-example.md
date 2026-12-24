# Example of readable code: the web app

Read this before writing or changing code in `apps/web`. For `apps/api`, read `.claude/skills/node-api-practices/references/good-code-example.md`. The structure of a whole feature is in `example-feature.md`, in this folder. It shows the style this project wants, with real code from the room page: the chat of an agent. Each point has an **Avoid** block (what the code looked like before) and a **Prefer** block (what it looks like now). The reasons are in the text, never inside the code.

The goal: a person who did not write the code can read a component top to bottom and understand it, without a comment explaining it.

## The rules in one table

| Rule | Limit |
|---|---|
| Comments | None, and that includes comments inside JSX. A name or a structure says it instead. A reason that no name can say goes to the change's `design.md` |
| Function or component length | 25 lines at most. If the JSX alone is longer, split it into components |
| Nesting of logic | 3 levels at most. A condition inside JSX gets a name |
| Where logic goes | State, effects and event handling go in a hook in `hooks/`. The component composes and renders |
| Components | One component per file in `components/`, each with its own CSS Module |
| `"use client"` | Only on a file that uses state, effects or events. A component that only receives props needs none |
| Fixed texts and limits | In the feature's `constants.ts`, never as a literal in a component |
| Pure helpers | In the feature's `helpers.ts`, with names that say what they do. No `utils.ts` |
| Non-UI services (the API client) | Classes with their dependencies (base URL, `fetch`) passed to the constructor, as in the API. Components and hooks stay functions |
| Tests | In `apps/web/test/`, mirroring the source folders, never next to the component |

## 1. Comments: let the names and the attributes say it

**Avoid.** A comment inside the markup, and a documentation block on a helper:

```tsx
{/* A polite live region announces new messages and never moves the focus. */}
<div
  className={styles.messages}
  role="log"
  aria-live="polite"
  aria-busy={responding}
  aria-label={`Messages with ${agent.name}`}
>
```

```tsx
/** Joins the text parts. The result is rendered as a text node only, so markup in it is never interpreted. */
function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}
```

**Prefer.** The attributes are the explanation, because `role="log"`, `aria-live` and `aria-busy` already say what the region does. The helper has a name that says it returns text, and the text is rendered as a text node, so no one can read it as markup. The reason for the accessibility choice lives in the `room-page` spec and in `design.md`:

```tsx
<div
  className={styles.messages}
  role="log"
  aria-live="polite"
  aria-busy={responding}
  aria-label={`Messages with ${agentName}`}
>
```

```ts
export function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}
```

## 2. One component that does everything: split it

**Avoid.** `AgentChat` was one component of about 100 lines. It created the transport, ran the chat, reported its status to the parent, kept the text of the draft, decided when a message could be sent, and drew the list, the error and the form:

```tsx
export function AgentChat({ agent, roomId, initialMessages, createTransport, active, onStatusChange }: AgentChatProps) {
  const [transport] = useState(() => failOnAbort(createTransport(roomId, agent.id)));
  const { messages, sendMessage, status, error } = useChat({ id: agent.id, messages: initialMessages, transport });
  const [draft, setDraft] = useState("");
  const agentStatus = statusFromChat(status);
  const responding = agentStatus === "Responding";

  useEffect(() => {
    onStatusChange(agent.id, agentStatus);
  }, [agent.id, agentStatus, onStatusChange]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // ...
  }

  return (
    <section>
      <div role="log">
        {messages.length === 0 && !error ? <p>No messages yet.</p> : null}
        <ul>
          {messages.map((message) => (
            <li key={message.id}>{/* author, text, class by role */}</li>
          ))}
        </ul>
        {error ? <p>{FAILURE_MESSAGE}</p> : null}
      </div>
      <form>{/* label, textarea, button */}</form>
    </section>
  );
}
```

**Prefer.** The component only composes. The chat logic is a hook, and each visible part is its own component:

```tsx
export function AgentChat({ agent, active, ...chatOptions }: AgentChatProps) {
  const chat = useAgentChat({ agentId: agent.id, ...chatOptions });

  return (
    <section className={styles.chat} hidden={!active} aria-label={`Chat with ${agent.name}`}>
      <MessageList
        messages={chat.messages}
        agentName={agent.name}
        responding={chat.responding}
        failed={chat.failed}
      />
      <MessageForm agent={agent} responding={chat.responding} onSend={chat.send} />
    </section>
  );
}
```

```
features/room/
├── constants.ts
├── helpers.ts
├── components/
│   ├── agent-chat.tsx        composes the pieces
│   ├── message-list.tsx      the log region, the empty notice and the failure
│   ├── message-item.tsx      one message
│   └── message-form.tsx      the text box and the send button
└── hooks/
    ├── use-agent-chat.ts     transport, chat state, status reporting
    └── use-message-draft.ts  the draft text and the rules for sending it
```

Why: each file is between 20 and 36 lines, a person can read one without the others, and each piece is tested for what it shows. The structure follows the `nextjs-react-practices` skill.

## 3. State and effects belong in a hook

**Avoid.** Event handling and its rules written inside the component, next to the markup (the `handleSubmit` above).

**Prefer.** A hook with a name that says what it manages. The component that uses it stays about layout:

```ts
export function useMessageDraft({ responding, onSend }: UseMessageDraftOptions) {
  const [draft, setDraft] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (text === "" || responding) {
      return;
    }
    setDraft("");
    onSend(text);
  }

  return { draft, setDraft, submit };
}
```

```tsx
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
```

The early `return` in `submit` keeps the logic flat: the two cases that do nothing leave first, and the line that sends comes last.

## 4. A condition inside the markup gets a name

**Avoid.** A boolean expression written inside the JSX, so the reader has to work out what it means:

```tsx
{messages.length === 0 && !error ? <p className={styles.empty}>No messages yet.</p> : null}
```

**Prefer.** A constant that says what the condition means:

```tsx
const showEmptyNotice = messages.length === 0 && !failed;
```

```tsx
{showEmptyNotice ? <p className={styles.empty}>{NO_MESSAGES_TEXT}</p> : null}
```

The same goes for a class chosen by a condition: `const fromUser = message.role === "user";` before the `return`, not a ternary of two long expressions inside the attribute.

## 5. Fixed texts, limits and helpers: one file each

**Avoid.** A text and a limit written as literals inside the component (`maxLength={10000}`, a message string at the top of the file), and a helper function at the bottom of the component file.

**Prefer.** The feature has these files, and only the ones it needs:

```ts
export const FAILURE_MESSAGE = "The agent could not answer. Please try again.";
export const NO_MESSAGES_TEXT = "No messages yet.";
export const MAX_MESSAGE_LENGTH = 10_000;
```

```ts
export function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

export function authorName(message: UIMessage, agentName: string): string {
  return message.role === "user" ? "You" : agentName;
}
```

Why: the limit of the form is the same number the API enforces, so it has one name that is easy to find and change. A text used in a component and in its test has one source.

## 6. One component per file, each with its own styles

**Avoid.** One CSS Module of a hundred lines shared by the list, the items and the form.

**Prefer.** `message-list.tsx` imports `message-list.module.css`, `message-item.tsx` imports `message-item.module.css`, and so on. A component can be moved, renamed or deleted with its styles, and a class name never has to be searched across the whole feature.

## 7. `"use client"` only where it is needed

`AgentChat` and `MessageForm` use hooks, so they start with `"use client"`. `MessageList` and `MessageItem` only receive props and draw them, so they have no directive and stay out of the client's responsibility. A hook file has no directive: the component that calls it carries it.

## 8. Where the tests live

**Avoid.** `agent-chat.test.tsx` next to `agent-chat.tsx`.

**Prefer.** A `test/` folder at the root of the app, with the same structure as the source:

```
apps/web/
├── features/room/components/message-form.tsx
└── test/
    ├── features/room/components/message-form.test.tsx
    └── support/
        └── fake-transport.ts
```

Test helpers (the fake transport, builders) live in `test/support/`. A test finds elements by role and visible text, as a user would. One test per spec scenario at the lowest layer that can show it: a rule about the draft is tested on `useMessageDraft`, and what the user sees is tested on the component. Keep the tests for accessibility (the `log` region, `aria-busy`), for failures that show no technical text, and for text that contains markup being shown as text.

## Checklist before you finish

- No comments in the files you touched, including `{/* */}` in JSX.
- Every function and component is 25 lines or fewer, and logic is at most 3 levels deep.
- State and effects are in a hook, and a component only composes and renders.
- A condition inside JSX has a name, and a long class expression is a constant before the `return`.
- No literal text or limit inside a component: it is in `constants.ts`. Helpers are in `helpers.ts`.
- One component per file with its own CSS Module, and `"use client"` only where the file needs it.
- A new test is in `apps/web/test/`, not next to the source.
