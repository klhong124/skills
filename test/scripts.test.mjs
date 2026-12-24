// Runs the scripts of skills-reminder and skills-manager on made-up projects in temporary folders.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { find, isMergedAway, listSkills, match, overlaps, readFrontmatter } from "../skills/skills-manager/scripts/list-skills.mjs";

const scripts = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "skills-manager", "scripts");
const temporary = realpathSync(mkdtempSync(join(tmpdir(), "skills-test-")));
after(() => rmSync(temporary, { recursive: true, force: true }));

const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const skill = (folder, name, description = `Use when testing ${name}.`, more = "") => write(join(folder, name, "SKILL.md"), `---\nname: ${name}\ndescription: ${description}\n${more}---\n\n# ${name}\n`);

// A project and a home folder of its own, so the skills on this computer stay out of it.
let count = 0;
function world() {
  const base = join(temporary, String((count += 1)));
  const [home, project, empty] = ["home", "project", "empty"].map((name) => join(base, name));
  for (const folder of [home, join(project, ".git"), empty]) mkdirSync(folder, { recursive: true });
  const env = { ...process.env, HOME: home, USERPROFILE: home, PATH: empty };
  const run = (script, ...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(scripts, script), ...args], { cwd: project, env, encoding: "utf8" });
    return { status, out: stdout + stderr };
  };
  return {
    base,
    home,
    project,
    run,
    list: () => JSON.parse(run("list-skills.mjs", "--json").out),
    draft: (name, from, more = "") => {
      const folder = join(base, "draft", name);
      skill(join(base, "draft"), name, "Use when merging.", `metadata:\n  merged-from: "${from}"\n`);
      if (more) writeFileSync(join(folder, "SKILL.md"), `${readFileSync(join(folder, "SKILL.md"), "utf8")}${more}`);
      return folder;
    },
  };
}

test("frontmatter: plain, quoted, folded, literal and nested values", () => {
  const data = readFrontmatter(`\uFEFF---\r\nname: one # a comment\r\ndescription: "Use when \\"it\\" breaks: always"\r\nmetadata:\r\n  version: '1.0'\r\n  by: 'it''s me'\r\n---\r\n# One`);
  assert.deepEqual(data, { name: "one", description: 'Use when "it" breaks: always', metadata: { version: "1.0", by: "it's me" } });
  assert.equal(readFrontmatter("---\ndescription: >\n  one\n  two\n\n  three\n---\n").description, "one two\nthree");
  assert.equal(readFrontmatter("---\ndescription: |-\n  one\n  two\n---\n").description, "one\ntwo");
  assert.equal(readFrontmatter("---\ndescription: one\n  two\nname: x\n---\n").description, "one two");
  assert.deepEqual(readFrontmatter("# No frontmatter"), {});
});

test("a skill that is reached through links counts once", () => {
  const { home, project } = world();
  skill(join(project, ".agents/skills"), "toast");
  mkdirSync(join(project, ".claude/skills"), { recursive: true });
  symlinkSync("../../.agents/skills/toast", join(project, ".claude/skills/toast"), "dir");
  const [toast, ...rest] = listSkills({ cwd: project, home });
  assert.equal(rest.length, 0);
  assert.equal(toast.folders.length, 2);
  assert.deepEqual([toast.where, toast.editable, toast.copies], ["project", true, []]);
});

test("copies in the project and the home folder are one skill, and differences are noticed", () => {
  const { home, project } = world();
  skill(join(project, ".claude/skills"), "same");
  skill(join(home, ".claude/skills"), "same");
  skill(join(project, ".claude/skills"), "other", "Use when old.");
  skill(join(home, ".claude/skills"), "other", "Use when new.");
  const skills = listSkills({ cwd: join(project), home });
  assert.deepEqual(skills.map(({ id, copies }) => [id, copies.map((copy) => copy.same)]).sort(), [["other", [false]], ["same", [true]]]);
});

test("account and plugin skills are listed, but not as the user's to change", () => {
  const { home, list } = world();
  skill(join(home, ".claude/skills/synced/abc"), "docs");
  const plugin = join(home, ".claude/plugins/cache/shop/money/1.0.0");
  write(join(plugin, ".claude-plugin/plugin.json"), '{ "name": "money" }');
  skill(join(plugin, "skills"), "invoices");
  assert.deepEqual(list().map(({ id, where, editable }) => [id, where, editable]), [["anthropic-skills:docs", "account", false], ["money:invoices", "plugin", false]]);
});

test("a full name wins over a bare one", () => {
  const skills = [{ id: "sales:triage", name: "triage" }, { id: "triage", name: "triage" }, { id: "money:pay", name: "pay" }, { id: "shop:pay", name: "pay" }];
  assert.deepEqual(find(skills, "triage").map(({ id }) => id), ["triage"]);
  assert.deepEqual(find(skills, "pay").map(({ id }) => id), ["money:pay", "shop:pay"]);
});

test("a pair is found by the word that both keep using", () => {
  const { home, project } = world();
  const folder = join(project, ".claude/skills");
  skill(folder, "toast-stack", "Make notifications feel crafted, older toasts step back. Use when building toasts or a toast covers a button.");
  skill(folder, "ask-sonner", "Guide to Sonner, the React toast library. Pick the right toast call, style toasts, or fix toasts that appear twice.");
  skill(folder, "table-rows", "Make data tables behave, with a sticky header. Use when building tables or a header covers a button.");
  skill(folder, "invoices", "Write invoices and chase late payments. Use when money is owed.");
  const skills = listSkills({ cwd: project, home });
  assert.deepEqual(overlaps(skills).map((pair) => pair.skills.sort().join("+"))[0], "ask-sonner+toast-stack");
  assert.equal(match(skills, "a toast notification")[0].skill.id, "toast-stack");
  assert.deepEqual(match(skills, "zebra"), []);
});

test("redirect: a merge, the same merge again, and undo", () => {
  const { base, project, run, list, draft } = world();
  const folder = join(project, ".agents/skills");
  skill(folder, "one", "Use when one.", "disable-model-invocation: true\n");
  skill(folder, "two");
  mkdirSync(join(project, ".claude/skills"), { recursive: true });
  for (const name of ["one", "two"]) symlinkSync(`../../.agents/skills/${name}`, join(project, ".claude/skills", name), "dir");
  cpSync(folder, join(base, "before"), { recursive: true });
  const command = ["redirect.mjs", "both", "--from", "one,two", "--draft", draft("both", "one, two")];

  const dry = run(...command, "--dry-run");
  assert.equal(dry.status, 0);
  assert.equal(dry.out.match(/^Would: /gm).length, 4);
  assert.ok(!existsSync(join(folder, "both")));

  assert.equal(run(...command).status, 0);
  const pointer = readFrontmatter(readFileSync(join(folder, "one/SKILL.md"), "utf8"));
  assert.deepEqual(pointer, { name: "one", description: "Merged into both. Use the both skill instead of this one.", "disable-model-invocation": "true", metadata: { "merged-into": "both" } });
  assert.ok(existsSync(join(project, ".claude/skills/both/SKILL.md")));
  assert.ok(existsSync(join(folder, "one/../both/SKILL.md")), "the pointer's link works");
  const skills = list();
  assert.deepEqual(skills.filter((skill) => !isMergedAway(skills, skill)).map(({ id }) => id), ["both"]);
  assert.match(run("list-skills.mjs").out, /^1 skills? installed/);

  assert.match(run("redirect.mjs", "both", "--from", "one,two").out, /^Already pointing to both/);

  assert.equal(run("redirect.mjs", "both", "--undo").status, 0);
  for (const name of ["one", "two"]) {
    assert.equal(readFileSync(join(folder, name, "SKILL.md"), "utf8"), readFileSync(join(base, "before", name, "SKILL.md"), "utf8"));
    assert.ok(!existsSync(join(folder, name, "SKILL.before-merge.md")));
  }
  assert.equal(run("redirect.mjs", "both", "--undo").status, 1);
});

test("redirect: a project skill and a personal skill each find the merged one next to them", () => {
  const { home, project, run, draft } = world();
  skill(join(project, ".claude/skills"), "one");
  skill(join(home, ".claude/skills"), "two");
  assert.equal(run("redirect.mjs", "both", "--from", "one,two", "--draft", draft("both", "one, two")).status, 0);
  for (const folder of [project, home]) assert.ok(existsSync(join(folder, ".claude/skills/both/SKILL.md")));
});

test("redirect: plugin skills get a line for the instructions instead of a pointer", () => {
  const { home, project, run, list, draft } = world();
  const plugin = join(home, ".claude/plugins/cache/shop/money/1.0.0");
  write(join(plugin, ".claude-plugin/plugin.json"), '{ "name": "money" }');
  for (const name of ["pay", "payments"]) skill(join(plugin, "skills"), name);
  const { status, out } = run("redirect.mjs", "paying", "--from", "money:pay,money:payments", "--draft", draft("paying", "money:pay, money:payments"));
  assert.equal(status, 0);
  assert.match(out, /~\/\.claude\/CLAUDE\.md\):\n.*points to `money:pay` or `money:payments`, use the `paying` skill instead/);
  assert.ok(existsSync(join(home, ".claude/skills/paying/SKILL.md")));
  assert.ok(!readFileSync(join(plugin, "skills/pay/SKILL.md"), "utf8").includes("merged"));
  const skills = list();
  assert.deepEqual(skills.filter((skill) => !isMergedAway(skills, skill)).map(({ id }) => id), ["paying"]);

  const undo = run("redirect.mjs", "paying", "--undo");
  assert.equal(undo.status, 0);
  assert.match(undo.out, /^Take the line about money:pay, money:payments out/);

  const cloud = run("redirect.mjs", "paid", "--from", "money:pay,money:payments", "--draft", draft("paid", "money:pay, money:payments"), "--in", "project");
  assert.match(cloud.out, /CLAUDE\.md in this project\):\n/);
  assert.ok(existsSync(join(project, ".claude/skills/paid/SKILL.md")));
  assert.ok(!existsSync(join(home, ".claude/skills/paid")));
});

test("redirect: refuses what would go wrong, and then changes nothing", () => {
  const { home, project, run, draft } = world();
  const folder = join(project, ".claude/skills");
  for (const name of ["one", "two", "taken"]) skill(folder, name);
  for (const name of ["a", "b"]) {
    const plugin = join(home, `.claude/plugins/cache/shop/${name}/1.0.0`);
    write(join(plugin, ".claude-plugin/plugin.json"), `{ "name": "${name}" }`);
    skill(join(plugin, "skills"), "triage");
  }
  const good = draft("both", "one, two");
  const refused = (reason, ...args) => {
    const { status, out } = run("redirect.mjs", ...args);
    assert.equal(status, 1, reason);
    assert.match(out, reason);
    assert.match(out, /Nothing was changed\.\n$/);
  };
  refused(/Say which merged skill/);
  refused(/Say which skills were merged/, "both");
  refused(/Not installed: three/, "both", "--from", "one,three", "--draft", good);
  refused(/triage could be a:triage or b:triage/, "both", "--from", "one,triage", "--draft", good);
  refused(/needs a name of its own/, "one", "--from", "one,two", "--draft", good);
  refused(/isn't installed\. Pass the folder/, "both", "--from", "one,two");
  refused(/There is no SKILL\.md/, "both", "--from", "one,two", "--draft", project);
  refused(/taken is already installed/, "taken", "--from", "one,two", "--draft", good);
  refused(/its name is "both", not "pair"/, "pair", "--from", "one,two", "--draft", good);
  refused(/merged-from: "one, two"/, "less", "--from", "one,two", "--draft", draft("less", "one"));
  refused(/links to references\/gone\.md/, "link", "--from", "one,two", "--draft", draft("link", "one, two", "\n[gone](references/gone.md) `[code](x.md)`\n"));
  for (const name of ["one", "two"]) assert.ok(!existsSync(join(folder, name, "SKILL.before-merge.md")));
});

test("panel: groups, wildcards, merges, and what needs a look", () => {
  const { base, home, project, run, draft } = world();
  const folder = join(project, ".claude/skills");
  skill(folder, "one", '"Use when <b>bold</b> & \\"quoted\\"."');
  for (const name of ["two", "three", "loose"]) skill(folder, name);
  const plugin = join(home, ".claude/plugins/cache/shop/money/1.0.0");
  write(join(plugin, ".claude-plugin/plugin.json"), '{ "name": "money" }');
  for (const name of ["pay", "tax"]) skill(join(plugin, "skills"), name);
  const plan = join(base, "plan.json");
  const page = join(base, "panel.html");
  const panel = (content) => {
    writeFileSync(plan, typeof content === "string" ? content : JSON.stringify(content));
    return run("panel.mjs", plan, "--out", page);
  };

  const { status, out } = panel({
    types: [{ name: "Letters & words", skills: ["one", "two", "three", "gone"] }, { name: "Tax", skills: ["money:tax"] }, { name: "Money", skills: ["money:*"] }],
    merges: [{ name: "both", skills: ["one", "two"], why: "Same <job>." }],
  });
  assert.equal(status, 0);
  assert.match(out, /"gone" isn't installed/);
  assert.match(out, /1 without a type: loose/);
  const html = readFileSync(page, "utf8");
  for (const heading of ["Letters &#38; words <span>3", "Tax <span>1", "Money <span>1", "Not sorted yet <span>1"]) assert.ok(html.includes(`<h2>${heading}</span></h2>`), heading);
  assert.ok(html.includes("Use when &#60;b&#62;bold&#60;/b&#62; &#38; &#34;quoted&#34;."));
  assert.ok(!html.includes("<b>bold</b>"));
  assert.ok(html.includes('data-copy="Use the skills-manager skill to merge one and two into one skill called both."'));
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//, "the page loads nothing from the internet");

  // After the merge, an update brings `one` back.
  assert.equal(run("redirect.mjs", "both", "--from", "one,two", "--draft", draft("both", "one, two")).status, 0);
  skill(folder, "one", "Use when one is new.");
  assert.match(panel({ types: [{ name: "All", skills: ["both", "one", "three", "loose", "money:*"] }] }).out, /Came back after an update: one, merged into both/);
  const later = readFileSync(page, "utf8");
  assert.ok(later.includes("Needs a look"));
  assert.ok(later.includes('data-copy="Use the skills-manager skill to undo the merge of both."'));

  assert.match(panel("{ nope").out, /Can't read/);
  assert.match(panel({ types: { All: ["one"] } }).out, /are lists of/);
});
