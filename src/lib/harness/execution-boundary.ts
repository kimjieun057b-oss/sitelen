import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export type IsolatedRunResult = {
  runId: string;
  workDir: string;
  command: string;
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
};

export type RunIsolatedOptions = {
  /** Path to the source git repo to branch off. Must be a clean git worktree. */
  repoPath: string;
  /** Git ref to isolate from. Defaults to HEAD. */
  baseRef?: string;
  /** Shell command to run inside the isolated working directory. */
  command: string;
  /** Kill the command if it runs longer than this. Defaults to 30s. */
  timeoutMs?: number;
};

function execGit(args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile("git", args, { cwd }, (error, _stdout, stderr) => {
      if (error) {
        reject(new Error(`git ${args.join(" ")} failed: ${stderr || error.message}`));
        return;
      }
      resolve();
    });
  });
}

/** Harness itself failed to terminate a timed-out process — distinct from the process merely running long. */
export class HarnessKillFailedError extends Error {}

/** Issues the OS-level kill. Does not confirm death — callers must verify via isAlive(). */
function killTree(pid: number): Promise<void> {
  if (process.platform === "win32") {
    return new Promise((resolve) => {
      execFile("taskkill", ["/PID", String(pid), "/T", "/F"], () => resolve());
    });
  }
  return new Promise((resolve) => {
    try {
      process.kill(-pid, "SIGKILL");
    } catch {
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        /* already gone */
      }
    }
    resolve();
  });
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Gaps between liveness checks after a kill, growing instead of fixed:
 * a process that's slow to die tends to stay slow, so hammering it every
 * 100ms just wastes checks — back off and give the OS more room each time.
 */
const KILL_VERIFY_BACKOFF_MS = [100, 200, 400, 800, 1600, 3200];

/** Kills `pid`'s tree and polls (with growing backoff) until it's confirmed dead. */
async function killTreeAndVerify(pid: number): Promise<number> {
  const start = Date.now();
  await killTree(pid);

  if (!isAlive(pid)) return Date.now() - start;

  for (const delay of KILL_VERIFY_BACKOFF_MS) {
    await sleep(delay);
    if (!isAlive(pid)) return Date.now() - start;
  }

  const totalGraceMs = KILL_VERIFY_BACKOFF_MS.reduce((sum, ms) => sum + ms, 0);
  throw new HarnessKillFailedError(
    `PID ${pid} 프로세스를 강제 종료하지 못했습니다 (유예 ${totalGraceMs}ms 초과). 하네스 격리 자체의 실패입니다.`,
  );
}

export type CommandResult = {
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  durationMs: number;
  /** Only set when timedOut: how long the forced kill actually took to confirm. */
  killLatencyMs?: number;
};

/**
 * Runs `command` in `cwd` via bash, force-killing the whole process tree on timeout.
 * Rejects with HarnessKillFailedError if the kill itself can't be confirmed —
 * that's a harness failure, not a normal timed-out result.
 */
export function runCommandWithTimeout(
  command: string,
  cwd: string,
  timeoutMs: number,
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let killRequestedAt: number | undefined;
    let settled = false;

    const child = spawn(command, {
      cwd,
      shell: "bash",
      detached: process.platform !== "win32",
    });

    // Computed at the moment we actually settle, not inside the async kill
    // chain — 'close' can legitimately fire before that chain resolves, and
    // capturing it there risks reading a value that hasn't been set yet.
    const finish = (exitCode: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        exitCode,
        timedOut,
        stdout,
        stderr,
        durationMs: Date.now() - start,
        killLatencyMs: killRequestedAt !== undefined ? Date.now() - killRequestedAt : undefined,
      });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killRequestedAt = Date.now();
      if (!child.pid) return;
      killTreeAndVerify(child.pid)
        .then(() => {
          // Confirmed dead via polling — give the normal 'close' event a short
          // window to arrive with real stdio, but don't hang forever on it.
          setTimeout(() => finish(null), 1000);
        })
        .catch((error: unknown) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(error instanceof Error ? error : new Error(String(error)));
        });
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("close", (code) => finish(code));
  });
}

export type IsolatedWorkspace = {
  runId: string;
  workDir: string;
  /** Removes the worktree. Always call this, success or failure. */
  dispose: () => Promise<void>;
};

/** Creates a disposable git worktree isolated from `repoPath`, without running anything in it. */
export async function createWorkspace(
  repoPath: string,
  baseRef = "HEAD",
): Promise<IsolatedWorkspace> {
  const runId = randomUUID();
  const workDir = path.join(tmpdir(), `sitelen-harness-${runId}`);

  await execGit(["worktree", "add", "--detach", workDir, baseRef], repoPath);

  return {
    runId,
    workDir,
    dispose: async () => {
      try {
        await execGit(["worktree", "remove", "--force", workDir], repoPath);
      } catch {
        rmSync(workDir, { recursive: true, force: true });
        await execGit(["worktree", "prune"], repoPath).catch(() => {});
      }
    },
  };
}

/**
 * Runs `command` inside a disposable git worktree isolated from `repoPath`,
 * then removes the worktree regardless of success, failure, or timeout.
 */
export async function runIsolated(opts: RunIsolatedOptions): Promise<IsolatedRunResult> {
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const { runId, workDir, dispose } = await createWorkspace(opts.repoPath, opts.baseRef);

  try {
    const result = await runCommandWithTimeout(opts.command, workDir, timeoutMs);
    return { runId, workDir, command: opts.command, ...result };
  } finally {
    await dispose();
  }
}
