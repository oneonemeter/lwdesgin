#!/usr/bin/env node
/**
 * DCO 检查：校验指定提交范围内的每个非合并提交都包含与作者邮箱匹配的
 * `Signed-off-by` 行。
 *
 * 范围优先级：
 * 1. 环境变量 DCO_RANGE（如 HEAD~3..HEAD）
 * 2. 环境变量 BASE_SHA 存在时：BASE_SHA..HEAD
 * 3. 环境变量 BASE_REF 存在时：merge-base(BASE_REF, HEAD)..HEAD
 * 4. 默认：最近一个提交（HEAD~1..HEAD，首次提交时为 HEAD）
 *
 * 本地直接运行：node scripts/check-dco.mjs
 */
import { execFileSync } from "node:child_process";

const SIGN_OFF_RE = /^Signed-off-by:\s*(.+?)\s*<([^<>\s]+)>\s*$/gim;

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function commitExists(rev) {
  try {
    execFileSync("git", ["cat-file", "-e", `${rev}^{commit}`], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

function resolveRange() {
  if (process.env.DCO_RANGE) return process.env.DCO_RANGE;

  const baseSha = process.env.BASE_SHA?.trim();
  if (baseSha && commitExists(baseSha)) {
    return `${baseSha}..HEAD`;
  }

  const baseRef = process.env.BASE_REF?.trim();
  if (baseRef && commitExists(baseRef)) {
    const mergeBase = git(["merge-base", "HEAD", baseRef]);
    return `${mergeBase}..HEAD`;
  }

  if (commitExists("HEAD~1")) return "HEAD~1..HEAD";
  return "HEAD";
}

function parseSignOffs(message) {
  const result = [];
  SIGN_OFF_RE.lastIndex = 0;
  let match = SIGN_OFF_RE.exec(message);
  while (match) {
    result.push({
      name: match[1].trim(),
      email: match[2].trim().toLowerCase(),
    });
    match = SIGN_OFF_RE.exec(message);
  }
  return result;
}

const range = resolveRange();
const shas = git(["rev-list", "--no-merges", range])
  .split("\n")
  .filter(Boolean);

const failed = [];
for (const sha of shas) {
  const raw = git(["show", "-s", "--format=%an%x00%ae%x00%B", sha]);
  const [authorName = "", authorEmail = "", ...rest] = raw.split("\u0000");
  const message = rest.join("\u0000");
  const signed = parseSignOffs(message).some(
    (item) => item.email === authorEmail.trim().toLowerCase()
  );
  const shortSha = sha.slice(0, 7);
  if (!signed) {
    failed.push(
      `  - ${shortSha} ${authorName} <${authorEmail}>`
    );
  }
}

if (failed.length) {
  console.error(
    `\nDCO check failed: ${failed.length} commit(s) missing a matching Signed-off-by:\n`
  );
  console.error(failed.join("\n"));
  console.error(
    "\nFix with `git commit --amend -s` (or `git rebase --signoff`, then force-push) and make sure `git config user.name` / `user.email` match the sign-off.\n"
  );
  process.exit(1);
}

console.log(
  `DCO check passed: ${shas.length} commit(s) in ${range} signed off.`
);
