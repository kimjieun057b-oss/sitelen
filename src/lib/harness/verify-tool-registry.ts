import { createWorkspace } from "./execution-boundary.ts";
import { ToolPermissionError, ToolRegistry } from "./tool-registry.ts";

const repoPath = process.argv[2];
if (!repoPath) {
  console.error("사용법: node verify-tool-registry.ts <fixture-repo-path>");
  process.exit(1);
}

let failures = 0;
function check(label: string, pass: boolean, detail?: string) {
  const mark = pass ? "PASS" : "FAIL";
  console.log(`[${mark}] ${label}${detail ? ` — ${detail}` : ""}`);
  if (!pass) failures += 1;
}

async function main() {
  const { workDir, dispose } = await createWorkspace(repoPath);

  try {
    const registry = new ToolRegistry({
      workDir,
      allowedPaths: ["lib/**"],
      allowedCommands: ["echo tool-registry-ok"],
    });

    console.log("\n--- 1) 허용 경로 밖 파일에 패치 시도 → 거부 ---");
    const originalPage = await registry.readFile("app/page.tsx");
    let rejectedOutsidePath = false;
    try {
      await registry.writePatch("app/page.tsx", "// injected");
    } catch (error) {
      rejectedOutsidePath = error instanceof ToolPermissionError;
    }
    check("allowedPaths(lib/**) 밖 writePatch가 예외로 거부됨", rejectedOutsidePath);
    const pageAfter = await registry.readFile("app/page.tsx");
    check("거부 후 파일 내용이 그대로임(실제로 안 써짐)", pageAfter === originalPage);

    console.log("\n--- (대조군) 허용 경로 안 쓰기는 통과 ---");
    await registry.writePatch("lib/metadata.ts", "export const pageMetadata = { title: 'x', description: 'patched' };\n");
    const metadataAfter = await registry.readFile("lib/metadata.ts");
    check("allowedPaths(lib/**) 안 writePatch는 실제로 반영됨", metadataAfter.includes("patched"));

    console.log("\n--- 2) 허용 목록에 없는 커맨드 실행 시도 → 거부 ---");
    let rejectedCommand = false;
    try {
      await registry.runCommand("rm -rf .");
    } catch (error) {
      rejectedCommand = error instanceof ToolPermissionError;
    }
    check("allowedCommands 밖 runCommand가 예외로 거부됨", rejectedCommand);
    const filesStillThere = await registry.listFiles("lib/*.ts");
    check(
      "거부 후에도 워크디렉터리가 멀쩡함(실제로 실행 안 됨)",
      filesStillThere.includes("lib/metadata.ts") && filesStillThere.includes("lib/sum.ts"),
      JSON.stringify(filesStillThere),
    );

    console.log("\n--- (대조군) 허용 커맨드는 통과 ---");
    const allowedResult = await registry.runCommand("echo tool-registry-ok");
    check(
      "allowedCommands 안 명령은 실제로 실행됨",
      allowedResult.exitCode === 0 && allowedResult.stdout.includes("tool-registry-ok"),
    );

    console.log("\n--- 3) 모든 도구 호출이 로그에 남는가 ---");
    const log = registry.getCallLog();
    check("호출 로그에 거부된 writePatch가 기록됨", log.some((e) => e.tool === "writePatch" && !e.allowed));
    check("호출 로그에 허용된 writePatch가 기록됨", log.some((e) => e.tool === "writePatch" && e.allowed));
    check("호출 로그에 거부된 runCommand가 기록됨", log.some((e) => e.tool === "runCommand" && !e.allowed));
    check("호출 로그에 허용된 runCommand가 기록됨", log.some((e) => e.tool === "runCommand" && e.allowed));
    check(
      "모든 로그 항목에 timestamp·args가 있음",
      log.every((e) => typeof e.timestamp === "string" && e.args !== undefined),
    );
  } finally {
    await dispose();
  }

  console.log(`\n${failures === 0 ? "모든 완료 기준 통과" : `${failures}개 실패`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("검증 스크립트 실행 중 오류:", error);
  process.exit(1);
});
