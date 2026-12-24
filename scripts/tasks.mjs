import { readFileSync, writeFileSync } from "node:fs";
import { argv, exit, stderr, stdout } from "node:process";
import { pathToFileURL } from "node:url";

const BOARD_FILE = "TASKS.md";
const ROADMAP_FILE = "docs/ROADMAP.md";

const PLACEHOLDER = "new";
const BOARD_ITEM = /^- \[[ x]\] .+ \((\d+|new)\) · Difficulty: \w+$/;
const BOARD_ID = /\((\d+|new)\) · Difficulty: (\w+)$/;
const ROADMAP_ITEM = /^(\d+|new)\. \[ \] /;
const ROADMAP_ID = /^(\d+|new)\./;
const SECTION_HEADING = /^## (To do|In progress|Done)$/;
const READING_ORDER = ["Done", "In progress", "To do", "Roadmap"];

function parseId(raw) {
  return raw === PLACEHOLDER ? null : Number(raw);
}

function boardEntries(lines) {
  let section = null;
  const entries = [];
  lines.forEach((line, index) => {
    section = SECTION_HEADING.exec(line)?.[1] ?? section;
    const found = BOARD_ITEM.exec(line);
    if (found) {
      entries.push({ file: "board", index, section, id: parseId(found[1]) });
    }
  });
  return entries;
}

function roadmapEntries(lines) {
  return lines.flatMap((line, index) => {
    const found = ROADMAP_ITEM.exec(line);
    return found ? [{ file: "roadmap", index, section: "Roadmap", id: parseId(found[1]) }] : [];
  });
}

function readEntries(texts) {
  const lines = { board: texts.board.split("\n"), roadmap: texts.roadmap.split("\n") };
  const entries = [...boardEntries(lines.board), ...roadmapEntries(lines.roadmap)];
  return { lines, entries };
}

function inReadingOrder(entries) {
  const inSection = (name) => entries.filter((entry) => entry.section === name);
  return READING_ORDER.flatMap((name) =>
    name === "Done" ? inSection(name).reverse() : inSection(name),
  );
}

function withId(file, line, id) {
  return file === "board"
    ? line.replace(BOARD_ID, `(${id}) · Difficulty: $2`)
    : line.replace(ROADMAP_ID, `${id}.`);
}

export function renumber(texts) {
  const { lines, entries } = readEntries(texts);
  inReadingOrder(entries).forEach((entry, position) => {
    const line = lines[entry.file][entry.index];
    lines[entry.file][entry.index] = withId(entry.file, line, position + 1);
  });
  return { board: lines.board.join("\n"), roadmap: lines.roadmap.join("\n") };
}

function placeholderProblems(entries) {
  const count = entries.filter((entry) => entry.id === null).length;
  return count > 0 ? [`${count} task(s) still have the (new) marker`] : [];
}

function duplicateProblems(ids) {
  const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);
  return repeated.length > 0 ? [`repeated numbers: ${[...new Set(repeated)].join(", ")}`] : [];
}

function gapProblems(ids) {
  const expected = Array.from({ length: Math.max(0, ...ids) }, (_, index) => index + 1);
  const missing = expected.filter((number) => !ids.includes(number));
  return missing.length > 0 ? [`missing numbers: ${missing.join(", ")}`] : [];
}

function idsIn(entries, section) {
  return entries.filter((entry) => entry.section === section).map((entry) => entry.id);
}

function orderProblems(entries, section) {
  const ids = idsIn(entries, section);
  const isAscending = ids.every((id, index) => index === 0 || id > ids[index - 1]);
  return isAscending ? [] : [`${section} is not in ascending order`];
}

function boundaryProblems(entries) {
  const todo = idsIn(entries, "To do");
  const roadmap = idsIn(entries, "Roadmap");
  const overlaps =
    todo.length > 0 && roadmap.length > 0 && Math.max(...todo) > Math.min(...roadmap);
  return overlaps ? ["a task of To do is numbered after a task of the roadmap"] : [];
}

export function findProblems(texts) {
  const { entries } = readEntries(texts);
  const ids = entries.map((entry) => entry.id).filter((id) => id !== null);
  return [
    ...placeholderProblems(entries),
    ...duplicateProblems(ids),
    ...gapProblems(ids),
    ...orderProblems(entries, "To do"),
    ...orderProblems(entries, "Roadmap"),
    ...boundaryProblems(entries),
  ];
}

function loadTexts() {
  return {
    board: readFileSync(BOARD_FILE, "utf8"),
    roadmap: readFileSync(ROADMAP_FILE, "utf8"),
  };
}

function runCheck() {
  const problems = findProblems(loadTexts());
  if (problems.length === 0) {
    return 0;
  }
  const list = problems.map((problem) => `- ${problem}`).join("\n");
  stderr.write(
    `Task numbering problems:\n${list}\nPlace new tasks with (new) and run pnpm tasks:renumber.\n`,
  );
  return 1;
}

function runRenumber() {
  const texts = renumber(loadTexts());
  writeFileSync(BOARD_FILE, texts.board);
  writeFileSync(ROADMAP_FILE, texts.roadmap);
  stdout.write("Tasks renumbered.\n");
  return 0;
}

function showUsage() {
  stderr.write("Usage: node scripts/tasks.mjs check|renumber\n");
  return 2;
}

const COMMANDS = { check: runCheck, renumber: runRenumber };

if (import.meta.url === pathToFileURL(argv[1] ?? "").href) {
  exit((COMMANDS[argv[2]] ?? showUsage)());
}
