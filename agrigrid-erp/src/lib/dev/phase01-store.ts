import {
  createInitialPhase01State,
  type Phase01DemoState,
} from "@/lib/dev/phase01-seed";

const globalKey = "__AGRIGRID_PHASE01_DEMO__";

function getGlobalState(): Phase01DemoState {
  const g = globalThis as typeof globalThis & { [globalKey]?: Phase01DemoState };
  if (!g[globalKey]) {
    g[globalKey] = createInitialPhase01State();
  }
  return g[globalKey]!;
}

export function getPhase01DemoState(): Phase01DemoState {
  return getGlobalState();
}

export function resetPhase01DemoState(): void {
  const g = globalThis as typeof globalThis & { [globalKey]?: Phase01DemoState };
  g[globalKey] = createInitialPhase01State();
}

export function newDemoId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}