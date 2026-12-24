#!/usr/bin/env node
// Installs everything this library lists: Ryan's own skills, then the recommended
// ones in package.json, each at the exact version that was checked before it was added.
//
//   npx -y github:klhong124/skills             into this project
//   npx -y github:klhong124/skills -g          for every project on this computer
//   npx -y github:klhong124/skills --dry-run   print the commands and stop
//
// Any other flag goes to the `skills` CLI as it is, for example `-a cursor`.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { skills: recommended } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
const flags = process.argv.slice(2).filter((flag) => flag !== "--dry-run");
const dryRun = process.argv.includes("--dry-run");
const failed = [];

for (const { source, ref, skills } of [{ source: "klhong124/skills", skills: ["*"] }, ...recommended]) {
  const args = ["-y", "skills@latest", "add", ref ? `${source}@${ref}` : source, "--skill", ...skills, "-y", ...flags];
  if (dryRun) {
    console.log(["npx", ...args].join(" "));
    continue;
  }
  // One source that is down should not stop the others. Windows needs a shell to find npx.
  const { status } = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });
  if (status !== 0) failed.push(source);
}

if (failed.length > 0) {
  console.error(`\nNot installed: ${failed.join(", ")}. Run this again to retry.`);
  process.exit(1);
}
