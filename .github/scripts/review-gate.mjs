// ABOUTME: Decides whether the Claude review job passes: claude[bot] must have said GOOD TO MERGE for this commit in this run.
// ABOUTME: The review workflow runs the base branch's copy; anything unclear or unreadable fails the job.

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const VERDICT = "VERDICT: GOOD TO MERGE -- no blocking issues";

// The review prompt asks for this line under the verdict; it ties a comment to one commit and one run.
export const marker = (sha, runId, attempt) => `Reviewed commit ${sha}, run ${runId}.${attempt}`;

const red = (reason) => ({ pass: false, reason });

const WORKFLOW = ".github/workflows/claude-review.yml";
const EDITS =
  "this pull request edits claude-review.yml, so the action fails: it goes to main first and Hector merges it (main never requires review)";
const DIFFERS =
  "the claude-review.yml that ran differs from main's: if this branch is older than main, merge main in; if develop's copy is newer, take the change to main first";
const LATE = "the comment arrived late: re-run the job";
const READ_LOG = "read the action step's log for its error";

// The action gives no review when the workflow that ran differs from the default branch's copy: it fails
// when the default branch has another version of the file, and skips when it has none.
// GITHUB_SHA is the merge commit whose copy ran; a contents read with no ref is the default branch.
async function cause(env, api, list, otherwise) {
  try {
    const ran = await api(`/contents/${WORKFLOW}?ref=${env.GITHUB_SHA}`);
    const main = await api(`/contents/${WORKFLOW}`);
    if (ran.sha === main.sha) return otherwise;
    const files = await list(`/pulls/${env.PR_NUMBER}/files`);
    return files.some((f) => f.filename === WORKFLOW || f.previous_filename === WORKFLOW) ? EDITS : DIFFERS;
  } catch {
    return `one of these: ${EDITS}; ${DIFFERS}; ${otherwise}`;
  }
}

export function decide({ comments, sha, liveSha, runId, attempt }) {
  if (!sha || !runId || !attempt) return red("the commit or run id is missing");
  if (liveSha !== sha) return red("the pull request head moved during the review");

  const wanted = marker(sha, runId, attempt);
  const ours = comments
    .filter((c) => c.user?.login === "claude[bot]")
    .map((c) => ({ ...c, lines: (c.body ?? "").split(/\r?\n/) }))
    .filter((c) => c.lines.includes(wanted));
  if (ours.length === 0) {
    return { ...red("claude[bot] posted no verdict for this commit in this run"), missing: true };
  }

  for (const c of ours) {
    if (c.updated_at !== c.created_at) return red("the verdict comment was edited");
    const [first, second] = c.lines.filter((line) => line !== "");
    if (c.lines[0] !== VERDICT || first !== VERDICT || second !== wanted) {
      return red("the verdict is not GOOD TO MERGE");
    }
  }
  return { pass: true, reason: "claude[bot] said GOOD TO MERGE for this commit" };
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {(url: string, init?: object) => Promise<{ ok: boolean, status: number, json: () => Promise<any> }>} fetchImpl
 */
export async function run(env, fetchImpl = fetch) {
  if (!env.GH_TOKEN || !env.REPO || !env.PR_NUMBER) throw new Error("the workflow inputs are missing");
  const api = async (path) => {
    const response = await fetchImpl(`https://api.github.com/repos/${env.REPO}${path}`, {
      headers: { authorization: `Bearer ${env.GH_TOKEN}`, accept: "application/vnd.github+json" },
    });
    if (!response.ok) throw new Error(`GitHub API answered ${response.status} for ${path}`);
    return response.json();
  };

  const list = async (path) => {
    const items = [];
    for (let page = 1; ; page++) {
      const batch = await api(`${path}?per_page=100&page=${page}`);
      items.push(...batch);
      if (batch.length < 100) return items;
    }
  };

  // Only a successful action step can have posted a verdict that counts.
  const outcome = env.ACTION_OUTCOME;
  if (outcome !== "success") {
    const ended = `the review action step ended '${outcome || "unknown"}', so no verdict counts`;
    if (outcome !== "failure") {
      return red(`${ended}: an earlier step failed or the action did not run; read the log above, then re-run the job`);
    }
    return red(`${ended}; ${await cause(env, api, list, READ_LOG)}`);
  }

  const comments = await list(`/issues/${env.PR_NUMBER}/comments`);
  const pull = await api(`/pulls/${env.PR_NUMBER}`);

  const result = decide({
    comments,
    sha: env.HEAD_SHA,
    liveSha: pull.head.sha,
    runId: env.RUN_ID,
    attempt: env.RUN_ATTEMPT,
  });
  if (!result.missing) return result;
  return red(`${result.reason}; ${await cause(env, api, list, LATE)}`);
}

// Real paths on both sides: a mismatch here would skip the check and exit 0.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { pass, reason } = await run(process.env);
    console.log(`review gate: ${pass ? "passed" : "failed"}: ${reason}`);
    process.exitCode = pass ? 0 : 1;
  } catch (error) {
    console.log(`review gate: failed: ${error.message}`);
    process.exitCode = 1;
  }
}
