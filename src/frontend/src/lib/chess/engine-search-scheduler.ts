/**
 * Shared in-tab scheduler for local engine workers.
 *
 * ChessMettle previously serialized each adapter independently, which still
 * allowed analysis, MultiPV, candidate verification and sparring workers from
 * different components to compete for CPU/memory. C3 routes all local engine
 * work through one FIFO permit so search output and device budgets cannot
 * interfere across consumers.
 */

let tail: Promise<void> = Promise.resolve();
let active = 0;
let queued = 0;

export interface EngineSchedulerSnapshot {
  active: number;
  queued: number;
}

export function engineSchedulerSnapshot(): EngineSchedulerSnapshot {
  return { active, queued };
}

export async function withEngineSearchPermit<T>(
  task: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted)
    throw new DOMException(
      "Engine search cancelled before start.",
      "AbortError",
    );

  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = tail;
  tail = previous.then(
    () => gate,
    () => gate,
  );
  queued += 1;
  await previous;
  queued -= 1;

  if (signal?.aborted) {
    release();
    throw new DOMException(
      "Engine search cancelled before start.",
      "AbortError",
    );
  }

  active += 1;
  try {
    return await task();
  } finally {
    active -= 1;
    release();
  }
}
