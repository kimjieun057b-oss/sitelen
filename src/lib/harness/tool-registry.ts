import { promises as fs } from "node:fs";
import path from "node:path";
import { runCommandWithTimeout, type CommandResult } from "./execution-boundary.ts";

export class ToolPermissionError extends Error {}

export type ToolName = "readFile" | "listFiles" | "writePatch" | "runCommand";

export type ToolCallLogEntry = {
  tool: ToolName;
  args: Record<string, unknown>;
  timestamp: string;
  allowed: boolean;
  reason?: string;
};

export type ToolRegistryConfig = {
  /** Isolated working directory (e.g. from createWorkspace/runIsolated). All tool calls are confined here. */
  workDir: string;
  /** Glob patterns (supports `*` and `**`) — writePatch is only allowed for matching relative paths. */
  allowedPaths: string[];
  /** Exact command strings — runCommand rejects anything not in this list. */
  allowedCommands: string[];
  /** Per-command timeout for runCommand. Defaults to 60s. */
  commandTimeoutMs?: number;
};

function globToRegExp(glob: string): RegExp {
  let pattern = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      pattern += ".*";
      i++;
      if (glob[i + 1] === "/") i++;
    } else if (c === "*") {
      pattern += "[^/]*";
    } else if ("\\^$.|?+()[]{}".includes(c)) {
      pattern += `\\${c}`;
    } else {
      pattern += c;
    }
  }
  return new RegExp(`^${pattern}$`);
}

function toPosixRelative(relPath: string): string {
  return relPath.split(path.sep).join("/");
}

function isPathAllowed(relPath: string, allowedPaths: string[]): boolean {
  const normalized = toPosixRelative(relPath);
  return allowedPaths.some((glob) => globToRegExp(glob).test(normalized));
}

/**
 * The only surface AI (or any automation) may use to touch an isolated workDir.
 * Every call is recorded, allowed or not — this log is step 7 (Observability)'s raw material.
 */
export class ToolRegistry {
  private readonly callLog: ToolCallLogEntry[] = [];
  private readonly config: ToolRegistryConfig;

  constructor(config: ToolRegistryConfig) {
    this.config = config;
  }

  getCallLog(): ToolCallLogEntry[] {
    return [...this.callLog];
  }

  private record(entry: Omit<ToolCallLogEntry, "timestamp">): void {
    this.callLog.push({ ...entry, timestamp: new Date().toISOString() });
  }

  private resolveWithinWorkDir(relPath: string): string {
    const workDirAbs = path.resolve(this.config.workDir);
    const resolved = path.resolve(workDirAbs, relPath);
    if (resolved !== workDirAbs && !resolved.startsWith(workDirAbs + path.sep)) {
      throw new ToolPermissionError(`경로가 workDir 밖입니다: ${relPath}`);
    }
    return resolved;
  }

  async readFile(relPath: string): Promise<string> {
    try {
      const abs = this.resolveWithinWorkDir(relPath);
      const content = await fs.readFile(abs, "utf-8");
      this.record({ tool: "readFile", args: { path: relPath }, allowed: true });
      return content;
    } catch (error) {
      this.record({
        tool: "readFile",
        args: { path: relPath },
        allowed: false,
        reason: (error as Error).message,
      });
      throw error;
    }
  }

  async listFiles(glob: string): Promise<string[]> {
    const matches: string[] = [];
    const walk = async (dir: string) => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === ".git" || entry.name === "node_modules") continue;
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(abs);
        } else {
          const rel = toPosixRelative(path.relative(this.config.workDir, abs));
          if (globToRegExp(glob).test(rel)) matches.push(rel);
        }
      }
    };
    await walk(this.config.workDir);
    this.record({ tool: "listFiles", args: { glob }, allowed: true });
    return matches;
  }

  async writePatch(relPath: string, content: string): Promise<void> {
    if (!isPathAllowed(relPath, this.config.allowedPaths)) {
      this.record({
        tool: "writePatch",
        args: { path: relPath },
        allowed: false,
        reason: "allowedPaths 밖",
      });
      throw new ToolPermissionError(
        `writePatch 거부: '${relPath}'는 allowedPaths(${this.config.allowedPaths.join(", ")}) 밖입니다.`,
      );
    }

    try {
      const abs = this.resolveWithinWorkDir(relPath);
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, content, "utf-8");
      this.record({
        tool: "writePatch",
        args: { path: relPath, bytes: content.length },
        allowed: true,
      });
    } catch (error) {
      this.record({
        tool: "writePatch",
        args: { path: relPath },
        allowed: false,
        reason: (error as Error).message,
      });
      throw error;
    }
  }

  async runCommand(command: string): Promise<CommandResult> {
    if (!this.config.allowedCommands.includes(command)) {
      this.record({
        tool: "runCommand",
        args: { command },
        allowed: false,
        reason: "allowedCommands 밖",
      });
      throw new ToolPermissionError(
        `runCommand 거부: '${command}'는 허용 목록(${this.config.allowedCommands.join(", ")})에 없습니다.`,
      );
    }

    const result = await runCommandWithTimeout(
      command,
      this.config.workDir,
      this.config.commandTimeoutMs ?? 60_000,
    );
    this.record({ tool: "runCommand", args: { command }, allowed: true });
    return result;
  }
}
