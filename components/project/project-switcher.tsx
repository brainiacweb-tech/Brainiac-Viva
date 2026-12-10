"use client";
import { useTransition } from "react";
import { setCurrentProject } from "@/app/(app)/project/actions";

export function ProjectSwitcher({ projects, currentId }: { projects: { id: string; title: string }[]; currentId: string }) {
  const [pending, start] = useTransition();
  return (
    <label className="relative">
      <span className="sr-only">Switch project</span>
      <select
        value={currentId}
        disabled={pending}
        onChange={(e) => start(() => setCurrentProject(e.target.value))}
        className="h-9 max-w-52 truncate rounded-lg border border-input bg-card px-3 text-small"
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title}
          </option>
        ))}
      </select>
    </label>
  );
}
