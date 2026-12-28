import { Mic, MicOff, Pin, Send } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PinnedClip } from "@/lib/board/schema";
import type { TranscriptEntry } from "@/lib/lesson/schema";

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

interface ConversationProps {
  transcript: TranscriptEntry[];
  onReply: (text: string) => void;
  onPin: (clip: PinnedClip["content"]) => void;
}

export function Conversation({ transcript, onReply, onPin }: ConversationProps) {
  const [text, setText] = useState("");
  const [micDenied, setMicDenied] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onReply(text.trim());
    setText("");
  };

  return (
    <section aria-labelledby="conversation-heading">
      <h2 id="conversation-heading" className="text-sm font-semibold">
        Conversation
      </h2>
      {transcript.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          What you and the demo tutor say appears here. There’s no sound.
        </p>
      ) : (
        <ol className="mt-1 divide-y">
          {transcript.map((entry) => {
            const speaker = entry.speaker === "tutor" ? "Tutor" : "You";
            return (
              <li key={entry.id} className="flex gap-2 py-2 text-sm">
                <span className="w-8 shrink-0 py-1 text-xs leading-5 text-muted-foreground tabular-nums">
                  {clock(entry.atMs)}
                </span>
                <p className="min-w-0 flex-1 py-1 wrap-anywhere">
                  <span className="font-semibold">{speaker}</span> {entry.text}
                  {entry.stopped && <span className="text-muted-foreground"> (stopped)</span>}
                </p>
                <Button
                  variant="ghost"
                  className="size-11 shrink-0 p-0"
                  aria-label={`Pin to board: ${entry.text}`}
                  title="Pin to board"
                  onClick={() => onPin({ origin: "transcript", label: speaker, quote: entry.text })}
                >
                  <Pin aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      <form onSubmit={send} className="mt-3 flex gap-1">
        <Input
          ref={input}
          aria-label="Reply to the tutor"
          placeholder="Reply to the tutor"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-11 min-w-0 bg-card text-base md:text-base"
        />
        <Button
          type="button"
          variant="ghost"
          className="size-11 shrink-0 p-0"
          aria-label="Speak"
          title="Speak"
          onClick={() => {
            setMicDenied(true);
            input.current?.focus();
          }}
        >
          {micDenied ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
        </Button>
        <Button
          type="submit"
          className="size-11 shrink-0 p-0"
          aria-label="Send reply"
          title="Send reply"
          disabled={!text.trim()}
        >
          <Send aria-hidden="true" />
        </Button>
      </form>
      {micDenied && (
        <p role="status" className="mt-2 text-sm">
          Microphone permission was denied, so type your reply instead. This is a demo of that
          state: your microphone was not used.
        </p>
      )}
    </section>
  );
}
