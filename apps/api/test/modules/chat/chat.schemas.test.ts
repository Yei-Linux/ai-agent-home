import { describe, expect, it } from "vitest";

import { MAX_MESSAGE_LENGTH } from "../../../src/modules/chat/chat.constants";
import { sendMessageBodySchema } from "../../../src/modules/chat/chat.schemas";

const textMessage = (text: string, extra: Record<string, unknown> = {}) => ({
  message: { id: "client-id", role: "user", parts: [{ type: "text", text }], ...extra },
});

describe("sendMessageBodySchema", () => {
  it("accepts a text message and trims its text", () => {
    const body = sendMessageBodySchema.parse(textMessage("  Hello  "));

    expect(body.message.parts[0]!.text).toBe("Hello");
  });

  it("accepts exactly the maximum length and refuses one more", () => {
    expect(() =>
      sendMessageBodySchema.parse(textMessage("a".repeat(MAX_MESSAGE_LENGTH))),
    ).not.toThrow();
    expect(() =>
      sendMessageBodySchema.parse(textMessage("a".repeat(MAX_MESSAGE_LENGTH + 1))),
    ).toThrow();
  });

  it("counts the length after trimming", () => {
    const padded = ` ${"a".repeat(MAX_MESSAGE_LENGTH)} `;

    expect(() => sendMessageBodySchema.parse(textMessage(padded))).not.toThrow();
  });

  it.each(["", "   "])("refuses a message that is only spaces (%j)", (text) => {
    expect(() => sendMessageBodySchema.parse(textMessage(text))).toThrow();
  });

  it("refuses a part that is not text", () => {
    const file = { type: "file", mediaType: "image/png", url: "data:image/png;base64,AAAA" };

    expect(() =>
      sendMessageBodySchema.parse({ message: { role: "user", parts: [file] } }),
    ).toThrow();
    expect(() =>
      sendMessageBodySchema.parse({
        message: { role: "user", parts: [{ type: "text", text: "hi" }, file] },
      }),
    ).toThrow();
  });

  it.each(["assistant", "system"])("refuses the role %j", (role) => {
    expect(() => sendMessageBodySchema.parse(textMessage("hi", { role }))).toThrow();
  });

  it.each([undefined, {}])("refuses a body that is not a message (%j)", (body) => {
    expect(() => sendMessageBodySchema.parse(body)).toThrow();
  });

  it("does not carry the id sent by the client", () => {
    const body = sendMessageBodySchema.parse(textMessage("hi", { id: "attacker-chosen" }));

    expect(JSON.stringify(body)).not.toContain("attacker-chosen");
  });
});
