"use client";
import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { addComment } from "@/app/(app)/lecturer/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export interface CommentItem {
  id: string;
  body: string;
  created_at: string;
  author: string;
  mine: boolean;
}

export function Comments({ projectId, path, comments }: { projectId: string; path: string; me: string; comments: CommentItem[] }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment" maxLength={2000} aria-label="Comment" className="min-h-20" />
        <Button size="sm" disabled={pending || !text.trim()} onClick={() => start(async () => { const r = await addComment(projectId, text, path); if (r.ok) setText(""); })}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />} Post
        </Button>
      </div>
      <ul className="space-y-2">
        {comments.map((c) => (
          <li key={c.id} className="rounded-lg border bg-background/60 p-3 text-small">
            <p className="text-xs text-muted-foreground">
              {c.author} · {new Date(c.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </p>
            <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
