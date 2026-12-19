"use client";

import * as React from "react";

import type { WorkspaceSnapshot } from "@/lib/server/workspace-load";

const WorkspaceContext = React.createContext<WorkspaceSnapshot | null>(null);

export function WorkspaceProvider({
  snapshot,
  children,
}: {
  snapshot: WorkspaceSnapshot;
  children: React.ReactNode;
}) {
  return (
    <WorkspaceContext.Provider value={snapshot}>
      {snapshot.error ? (
        <div className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          Records could not be loaded. {snapshot.error}
        </div>
      ) : null}
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceSnapshot {
  const snapshot = React.useContext(WorkspaceContext);
  if (!snapshot) throw new Error("Workspace records are not loaded.");
  return snapshot;
}
