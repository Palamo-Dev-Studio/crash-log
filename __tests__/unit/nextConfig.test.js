// ABOUTME: Guards Next.js config settings that protect files in the repository.
// ABOUTME: `next dev` writes AGENTS.md for AI agents unless agentRules is off.

import { describe, it, expect } from "vitest";
import nextConfig from "@/next.config.mjs";

describe("next.config.mjs", () => {
  it("keeps next dev from writing agent rules into AGENTS.md", () => {
    expect(nextConfig.agentRules).toBe(false);
  });
});
