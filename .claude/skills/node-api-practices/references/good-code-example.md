# Example of readable code: the API

Read this before writing or changing code in `apps/api`. For `apps/web`, read `.claude/skills/nextjs-react-practices/references/good-code-example.md` instead. The structure of a whole module is in `example-module.md`, in this folder. It shows the style this project wants, with real code from the `chat` module of the API. Each point has an **Avoid** block (what the code looked like before) and a **Prefer** block (what it looks like now). The reasons are in the text, never inside the code.

The goal: a person who did not write the code can read it top to bottom and understand it, without a comment explaining it.

## The rules in one table

| Rule | Limit |
|---|---|
| Comments | None. A name or a structure says it instead. A reason that no name can say goes to the change's `design.md` |
| Function or method length | 25 lines at most |
| Nesting of logic | 3 levels at most. A callback longer than one line becomes a named method |
| Services and repositories | Classes, with their dependencies passed to the constructor. No dependency injection library |
| Pure helpers | Plain functions in the module's `<feature>.helpers.ts` |
| Constants and limits | In the module's `<feature>.constants.ts`, with a name that says what they mean |
| Validation schemas | In the module's `<feature>.schemas.ts` |
| Tests | In a separate `test/` folder at the root of each app, mirroring `src/` |

## 1. Comments: let the name say it

**Avoid.** Each comment explains something a better name could say:

```ts
// Always given: without it the SDK prints the raw error, which can contain a secret.
onError: ({ error }) => {
  log.error(toLogFields(error), "model call failed");
  release();
},

// Not awaited. It keeps reading the answer when the client disconnects, so it is still saved.
void result.consumeStream();
```

**Prefer.** The name carries the intention. The long reason (the SDK prints raw errors) is written once in `design.md`, where it can be found and argued with:

```ts
onError: ({ error }) => this.logModelFailure(error, turn),
```

```ts
finishEvenIfClientLeaves(result);
```

```ts
export const NO_TRANSFORM_CACHE_CONTROL = "no-cache, no-transform";
```

Why: a comment goes stale when the code changes and nobody notices. A name is checked by the compiler every time it is used.

## 2. One long function with nested callbacks: split it

**Avoid.** `sendMessage` was about 70 lines and 9 levels deep. It took the conversation, kept a flag to release it once, saved the message, called the model, declared three callbacks inline and built the stream, all in one place:

```ts
async sendMessage(userId, roomId, agentId, text, { log }) {
  const agent = await agents.getAgent(userId, roomId, agentId);
  const model = models.getModel(agent.model);
  const conversation = await repository.findOrCreateConversation(roomId, agentId, userId);

  if (!guard.tryAcquire(conversation.id)) {
    throw new ConversationBusyError();
  }
  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      guard.release(conversation.id);
    }
  };

  try {
    await repository.appendMessage(conversation.id, { /* ... */ });
    const history = await repository.listMessages(conversation.id);
    const result = streamText({
      // ...
      onEnd: async ({ text: answer, finishReason }) => {
        try {
          if (finishReason !== "error" && answer !== "") {
            await repository.appendMessage(conversation.id, { /* ... */ });
          }
        } catch (error) {
          log.error(toLogFields(error), "could not save the answer");
        } finally {
          release();
        }
      },
      // ...
    });
    // ...
  } catch (error) {
    release();
    throw error;
  }
}
```

**Prefer.** The public method reads as the list of steps. Each step is a private method with a name, and each callback is one line that hands over to one of them:

```ts
async sendMessage(
  userId: string,
  roomId: string,
  agentId: string,
  text: string,
  { log }: { log: ChatLogger },
): Promise<AnswerStream> {
  const agent = await this.agents.getAgent(userId, roomId, agentId);
  const model = this.models.getModel(agent.model);
  const conversation = await this.conversations.findOrCreateConversation(roomId, agentId, userId);
  const release = this.takeConversation(conversation.id);

  try {
    await this.saveUserMessage(conversation.id, text);
    return await this.streamAnswer({ agent, model, conversationId: conversation.id, release, log });
  } catch (error) {
    release();
    throw error;
  }
}
```

```ts
private async streamAnswer(request: AnswerRequest): Promise<AnswerStream> {
  const { agent, model, ...turn } = request;
  const history = await this.conversations.listMessages(turn.conversationId);
  const assistantMessageId = this.generateId();

  const result = streamText({
    model,
    instructions: agent.instructions,
    messages: await convertToModelMessages(toModelInput(history)),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    abortSignal: AbortSignal.timeout(this.maxAnswerMs),
    onEnd: ({ text, finishReason }) =>
      this.saveAnswer({ ...turn, assistantMessageId, text, finishReason }),
    onError: ({ error }) => this.logModelFailure(error, turn),
    onAbort: turn.release,
  });
  finishEvenIfClientLeaves(result);

  return toUIMessageStream({
    stream: result.stream,
    generateMessageId: () => assistantMessageId,
    onError: () => MODEL_UNAVAILABLE,
  });
}
```

Why: the longest method is now 25 lines and the deepest logic is 3 levels. Each method can be understood, and tested, on its own. The "release only once" flag moved into a helper, `onceOnly`, so the service does not carry that detail.

## 3. A flag and a hand-made guard: give it a name and a home

**Avoid.** Local state in the middle of a method, to make a function safe to call twice:

```ts
let released = false;
const release = () => {
  if (!released) {
    released = true;
    guard.release(conversation.id);
  }
};
```

**Prefer.** A small helper with a name, in `chat.helpers.ts`, tested on its own:

```ts
export function onceOnly(action: () => void): () => void {
  let done = false;
  return () => {
    if (done) {
      return;
    }
    done = true;
    action();
  };
}
```

```ts
private takeConversation(conversationId: string): () => void {
  if (!this.guard.tryAcquire(conversationId)) {
    throw new ConversationBusyError();
  }
  return onceOnly(() => this.guard.release(conversationId));
}
```

## 4. Constants and helpers: one file each, named by purpose

**Avoid.** Limits and magic strings declared at the top of a service, a path declared inside the routes file, and helper functions at the bottom of the file that uses them.

**Prefer.** Every module has these files, and only the ones it needs:

```
modules/chat/
├── chat.constants.ts    limits, codes, paths: MAX_OUTPUT_TOKENS, MODEL_UNAVAILABLE, MESSAGES_PATH
├── chat.helpers.ts      pure functions used by the service: toLogFields, textMessage, onceOnly
├── chat.schemas.ts      validation schemas and the mappers to response shapes
├── chat.types.ts        domain types and interfaces
├── chat.service.ts      the ChatService class
├── chat.repository.ts   data access
├── chat.routes.ts       HTTP only
└── index.ts             what other modules may import
```

```ts
export const MODEL_UNAVAILABLE = "MODEL_UNAVAILABLE";

export const MAX_OUTPUT_TOKENS = 4096;
export const MAX_ANSWER_MS = 120_000;
export const MAX_MESSAGE_LENGTH = 10_000;

export const MESSAGES_PATH = "/rooms/:roomId/agents/:agentId/messages";
export const NO_TRANSFORM_CACHE_CONTROL = "no-cache, no-transform";
```

Why: a value used in two files has one source. Do not create a generic `utils.ts`. A helper used by several modules goes in `shared/`, in a file named for what it does.

## 5. Dependencies: classes with constructor injection, no library

**Avoid.** A factory function that closes over its dependencies and returns an object full of methods. It nests everything one level deeper and hides which methods are private.

**Prefer.** A class. The dependencies come in through the constructor, private methods stay private, and a test builds the class with fakes:

```ts
export class ChatService {
  private readonly agents: AgentAccess;
  private readonly conversations: ConversationRepository;
  private readonly models: ModelRegistry;
  private readonly guard: ConversationGuard;
  private readonly generateId: () => string;
  private readonly maxAnswerMs: number;

  constructor(dependencies: ChatServiceDependencies) {
    this.agents = dependencies.agents;
    this.conversations = dependencies.conversations;
    this.models = dependencies.models;
    this.guard = dependencies.guard;
    this.generateId = dependencies.generateId ?? randomUUID;
    this.maxAnswerMs = dependencies.maxAnswerMs ?? MAX_ANSWER_MS;
  }
}
```

The real objects are connected in one place, `server.ts`, in plain code:

```ts
const chatService = new ChatService({
  agents: agentService,
  conversations: createConversationRepository(database.db),
  models: createAnthropicModelRegistry(config.anthropicApiKey),
  guard: createInMemoryConversationGuard(),
});
```

Why no library (tsyringe, awilix, NestJS): about a dozen objects to connect do not need a container, and a container hides where each dependency comes from. Revisit when there are dozens of services.

Dependencies are typed by what the class needs (`AgentAccess`), not by the whole other service, so a test passes a few lines of fake.

## 6. Do not silence the compiler

**Avoid.** A non-null assertion because the schema allows a list of any length:

```ts
message.parts[0]!.text
```

**Prefer.** A schema that says there is exactly one part, so the type says it too:

```ts
parts: z.tuple([textPartSchema])
```

```ts
const [{ text }] = message.parts;
```

## 7. HTTP code stays in the routes file, and stays short

**Avoid.** A handler that validates, calls the service and also builds the streaming response header by header.

**Prefer.** The handler does three things (validate, call, reply). The reply that has detail is a named function next to it:

```ts
app.post(MESSAGES_PATH, async (request, reply) => {
  const { roomId, agentId } = agentParamsSchema.parse(request.params);
  const { message } = sendMessageBodySchema.parse(request.body);
  const [{ text }] = message.parts;
  const userId = getCurrentUserId(request);

  const stream = await chatService.sendMessage(userId, roomId, agentId, text, {
    log: request.log,
  });
  return replyWithStream(reply, stream);
});
```

## 8. Where the tests live

**Avoid.** Test files next to the code. In a module, more than half of the files were tests.

**Prefer.** A `test/` folder at the root of the app, with the same structure as `src/`:

```
apps/api/
├── src/
│   └── modules/chat/
│       ├── chat.service.ts
│       └── chat.helpers.ts
└── test/
    ├── modules/chat/
    │   ├── chat.service.test.ts
    │   └── chat.helpers.test.ts
    └── support/
        └── fake-conversation-repository.ts
```

Test helpers (fakes, builders, readers) live in `test/support/`. A test file is named after the file it covers. Write one test for each scenario of the specs at the lowest layer that can show it, and do not repeat the same check in the service, the route and the repository. Keep the tests for security and isolation (room of another owner, the key never leaking).

## Checklist before you finish

- No comments in the files you touched.
- Every function or method is 25 lines or fewer, and no logic goes deeper than 3 levels.
- A callback longer than one line became a named method.
- No limit, path, code or message is a literal inside a function: it is in `<feature>.constants.ts`.
- No `!`, no `as` to silence the compiler, no `any`.
- A service or repository is a class with constructor injection. A pure helper is a function.
- A new test is in `test/`, not next to the source.
