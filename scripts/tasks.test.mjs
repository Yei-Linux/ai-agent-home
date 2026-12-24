import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findProblems, renumber } from "./tasks.mjs";

const board = [
  "# Tasks",
  "",
  "## To do",
  "",
  "- [ ] Alpha (9) · Difficulty: Small",
  "- [ ] Beta (new) · Difficulty: Medium",
  "",
  "## In progress",
  "",
  "- [ ] Working (4) · Difficulty: High",
  "",
  "## Done",
  "",
  "- [x] Second (7) · Difficulty: Small",
  "- [x] First (1) · Difficulty: Small",
  "",
].join("\n");

const roadmap = [
  "# Roadmap",
  "",
  "## Lane A",
  "",
  "10. [ ] Gamma. · Difficulty: Small",
  "new. [ ] Delta. · Difficulty: Small",
  "",
  "<details>",
  "- [x] Old history with no number",
  "</details>",
  "",
].join("\n");

const texts = { board, roadmap };

describe("renumber", () => {
  const result = renumber(texts);

  it("numbers the finished tasks first, the oldest as 1", () => {
    assert.match(result.board, /First \(1\)/);
    assert.match(result.board, /Second \(2\)/);
  });

  it("continues with In progress, To do and the roadmap in the order they appear", () => {
    assert.match(result.board, /Working \(3\)/);
    assert.match(result.board, /Alpha \(4\)/);
    assert.match(result.board, /Beta \(5\)/);
    assert.match(result.roadmap, /^6\. \[ \] Gamma/m);
    assert.match(result.roadmap, /^7\. \[ \] Delta/m);
  });

  it("leaves the history of the roadmap and the difficulty of each task alone", () => {
    assert.match(result.roadmap, /- \[x\] Old history with no number/);
    assert.match(result.board, /Beta \(5\) · Difficulty: Medium/);
  });

  it("produces numbering that passes the check", () => {
    assert.deepEqual(findProblems(result), []);
  });
});

describe("findProblems", () => {
  it("reports a task that still has the (new) marker", () => {
    assert.ok(findProblems(texts).some((problem) => problem.includes("(new) marker")));
  });

  it("reports repeated numbers", () => {
    const repeated = renumber(texts).board.replace("Beta (5)", "Beta (4)");
    assert.ok(
      findProblems({ board: repeated, roadmap: renumber(texts).roadmap }).some((p) =>
        p.includes("repeated"),
      ),
    );
  });

  it("reports a gap in the numbers", () => {
    const gap = renumber(texts).roadmap.replace("7. [ ] Delta", "9. [ ] Delta");
    assert.ok(
      findProblems({ board: renumber(texts).board, roadmap: gap }).some((p) =>
        p.includes("missing"),
      ),
    );
  });

  it("reports a To do list that is out of order", () => {
    const swapped = renumber(texts)
      .board.replace("Alpha (4)", "Alpha (5)")
      .replace("Beta (5)", "Beta (4)");
    assert.ok(
      findProblems({ board: swapped, roadmap: renumber(texts).roadmap }).some((p) =>
        p.includes("ascending"),
      ),
    );
  });
});
