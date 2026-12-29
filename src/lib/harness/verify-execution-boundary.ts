import { execFile } from "node:child_process";
import { runIsolated } from "./execution-boundary.ts";

const repoPath = process.argv[2];
if (!repoPath) {
  console.error("사용법: node verify-execution-boundary.ts <fixture-repo-path>");
  process.exit(1);
}

function listWorktrees(cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("git", ["worktree", "list"], { cwd }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || error.message));
      else resolve(stdout);
    });
  });
}

let failures = 0;
function check(label: string, pass: boolean, detail?: string) {
  const mark = pass ? "PASS" : "FAIL";
  console.log(`[${mark}] ${label}${detail ? ` — ${detail}` : ""}`);
  if (!pass) failures += 1;
}

async function criterion1_singleRunLifecycle() {
  console.log("\n--- 1) 작업 디렉터리 생성 → 커맨드 실행 → 결과 수거 → 디렉터리 폐기 ---");
  const result = await runIsolated({
    repoPath,
    command: "echo hello-from-isolated && pwd",
  });
  check("명령이 격리 디렉터리에서 성공적으로 실행됨", result.exitCode === 0);
  check(
    "stdout이 수거됨",
    result.stdout.includes("hello-from-isolated"),
    JSON.stringify(result.stdout.trim()),
  );
  const worktrees = await listWorktrees(repoPath);
  check(
    "실행 후 worktree가 폐기되어 목록에 남지 않음",
    !worktrees.includes(result.runId),
  );
}

async function criterion2_parallelIsolation() {
  console.log("\n--- 2) 동일 작업 병렬 실행 시 서로 간섭하지 않음 ---");
  const [a, b] = await Promise.all([
    runIsolated({
      repoPath,
      command: 'echo "marker-A" > marker.txt && cat marker.txt',
    }),
    runIsolated({
      repoPath,
      command: 'echo "marker-B" > marker.txt && cat marker.txt',
    }),
  ]);

  check("두 실행의 workDir이 서로 다름", a.workDir !== b.workDir);
  check("A는 자신이 쓴 marker만 읽음 (B 값이 섞이지 않음)", a.stdout.includes("marker-A") && !a.stdout.includes("marker-B"));
  check("B는 자신이 쓴 marker만 읽음 (A 값이 섞이지 않음)", b.stdout.includes("marker-B") && !b.stdout.includes("marker-A"));
  check("둘 다 정상 종료", a.exitCode === 0 && b.exitCode === 0);

  const worktrees = await listWorktrees(repoPath);
  check(
    "병렬 실행 후에도 둘 다 폐기됨",
    !worktrees.includes(a.runId) && !worktrees.includes(b.runId),
  );
}

async function criterion3_timeoutKill() {
  console.log("\n--- 3) 실행 시간 초과 시 강제 종료 ---");
  const start = Date.now();
  const result = await runIsolated({
    repoPath,
    command: "sleep 9999",
    timeoutMs: 2000,
  });
  const elapsed = Date.now() - start;

  check("timedOut 플래그가 true", result.timedOut === true);
  check(
    "타임아웃 근처에서 종료됨 (9999초를 다 기다리지 않음)",
    elapsed < 10_000,
    `${elapsed}ms 소요`,
  );
  check(
    "실제 강제종료 소요시간(killLatencyMs)이 기록됨",
    typeof result.killLatencyMs === "number" && result.killLatencyMs >= 0,
    `killLatencyMs=${result.killLatencyMs}`,
  );

  const worktrees = await listWorktrees(repoPath);
  check(
    "타임아웃으로 죽은 경우에도 worktree가 정리됨",
    !worktrees.includes(result.runId),
  );
}

async function main() {
  await criterion1_singleRunLifecycle();
  await criterion2_parallelIsolation();
  await criterion3_timeoutKill();

  console.log(`\n${failures === 0 ? "모든 완료 기준 통과" : `${failures}개 실패`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("검증 스크립트 실행 중 오류:", error);
  process.exit(1);
});
