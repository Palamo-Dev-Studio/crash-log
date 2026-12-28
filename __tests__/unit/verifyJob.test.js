// ABOUTME: Tests the `verify` job: it waits for every test job and is green only when all of them succeeded.
// ABOUTME: Reads the workflows as text and runs the job's own shell command against each job result.
// @vitest-environment node

import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const DIR = path.resolve(__dirname, "../../.github/workflows");
const workflow = readFileSync(path.join(DIR, "ci.yml"), "utf-8");
const jobsBlock = workflow.slice(
  workflow.indexOf("\njobs:\n") + "\njobs:\n".length
);
const jobNames = [...jobsBlock.matchAll(/^ {2}([\w-]+):$/gm)].map((m) => m[1]);
const verify = jobsBlock.slice(jobsBlock.indexOf("\n  verify:\n"));

// Everything ci.yml does, comments aside. A change to what a job runs, or to whether or how it runs, changes
// this text, so it has to be made here too.
const EXPECTED = `name: CI
on:
  push:
    branches:
      - main
  pull_request:
    branches:
      - main
      - develop
jobs:
  test-and-build:
    name: Test and Build
    runs-on: ubuntu-latest
    env:
      NEXT_PUBLIC_SANITY_PROJECT_ID: placeholder
      NEXT_PUBLIC_SANITY_DATASET: production
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"
      - name: Install dependencies
        run: npm ci
      - name: Lint
        run: npm run lint
      - name: Run unit and integration tests
        run: npm test
      - name: Build for production
        run: npm run build
  verify:
    needs: [test-and-build]
    if: \${{ always() }}
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - env:
          RESULTS: \${{ toJSON(needs) }}
        run: echo "$RESULTS" | jq -e 'length > 0 and all(.[]; .result == "success")'`;

describe("verify job", () => {
  it("is exactly the expected workflow", () => {
    const code = workflow
      .split("\n")
      .filter((l) => l.trim() !== "" && !l.trim().startsWith("#"));
    expect(code.join("\n")).toBe(EXPECTED);
  });

  // With no `name:`, the job id is the check's name, and the branch rules ask for `verify`.
  it("keeps the job id as its check name", () => {
    expect(jobNames).toContain("verify");
    expect(verify).not.toMatch(/^ {4}name:/m);
  });

  it("runs even when a test job failed or was skipped", () => {
    expect(verify).toMatch(/^ {4}if: \$\{\{ always\(\) \}\}$/m);
    expect(workflow).not.toContain("continue-on-error");
  });

  it("waits for every other job in the workflow", () => {
    const needs = verify.match(/^ {4}needs: \[(.+)\]$/m)?.[1].split(", ");
    expect(jobNames).toContain("verify");
    expect(needs?.sort()).toEqual(
      jobNames.filter((n) => n !== "verify").sort()
    );
  });

  // A test job in any other workflow would be outside `needs`, so verify could pass without it.
  it("has no test jobs hiding in another workflow", () => {
    expect(readdirSync(DIR).sort()).toEqual(["ci.yml", "claude-review.yml"]);
  });

  it("runs lint, unit tests and build", () => {
    expect(jobNames).toEqual(["test-and-build", "verify"]);
    for (const command of ["npm run lint", "npm test", "npm run build"]) {
      expect(workflow).toContain(`run: ${command}\n`);
    }
  });

  const command = verify.match(/^ {8}run: (.+)$/m)?.[1] ?? "";
  const exit = (needs) =>
    spawnSync("bash", ["-eo", "pipefail", "-c", command], {
      env: { ...process.env, RESULTS: JSON.stringify(needs) },
    }).status;

  it("passes when every job succeeded", () => {
    expect(command).toContain("jq");
    expect(exit({ "test-and-build": { result: "success" } })).toBe(0);
  });

  it.each(["failure", "cancelled", "skipped", ""])(
    "is red when one job ended as '%s'",
    (result) => {
      expect(exit({ "test-and-build": { result } })).toBe(1);
    }
  );

  it("is red when results are missing", () => {
    expect(exit({})).not.toBe(0);
    expect(exit({ "test-and-build": {} })).not.toBe(0);
  });

  it("reads the results from the needs context", () => {
    expect(verify).toContain("RESULTS: ${{ toJSON(needs) }}");
  });
});
