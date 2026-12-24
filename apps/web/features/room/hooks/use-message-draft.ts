import { useState, type FormEvent } from "react";

type UseMessageDraftOptions = {
  responding: boolean;
  onSend: (text: string) => void;
};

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
