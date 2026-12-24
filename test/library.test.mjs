// Checks that every skill follows the format, and that the README and the installer agree with what is here.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readFrontmatter } from "../skills/skills-manager/scripts/list-skills.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...path) => readFileSync(join(root, ...path), "utf8");
const own = readdirSync(join(root, "skills"));
const recommended = JSON.parse(read("package.json")).skills;
const readme = read("README.md");
const KEYS = ["name", "description", "license", "allowed-tools", "metadata", "compatibility"];

for (const name of own) {
  test(`${name} follows the format`, () => {
    const source = read("skills", name, "SKILL.md");
    const data = readFrontmatter(source);
    assert.equal(data.name, name, "the name is the folder's name");
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64);
    assert.deepEqual(Object.keys(data).filter((key) => !KEYS.includes(key)), []);
    assert.ok(data.description.length > 0 && data.description.length <= 1024, `the description has ${data.description.length} characters`);
    assert.match(data.description, /^Use (when|at)\b/, "the description says when to use the skill");
    assert.doesNotMatch(data.description, /[<>]/);
    assert.ok(source.split("\n").length <= 500, "SKILL.md stays under 500 lines");

    const openai = read("skills", name, "agents", "openai.yaml");
    assert.match(openai, /^interface:\n {2}display_name: ".+"\n {2}short_description: ".+"\n$/);
  });

  test(`${name} only links to files it has`, () => {
    const files = readdirSync(join(root, "skills", name), { recursive: true }).filter((file) => file.endsWith(".md"));
    for (const file of files) {
      const text = read("skills", name, file).replace(/```[^]*?```|`[^`\n]*`/g, "");
      for (const [, link] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) {
        assert.ok(existsSync(join(root, "skills", name, dirname(file), decodeURI(link))), `${file} links to ${link}`);
      }
    }
  });

  test(`${name} is in the README`, () => {
    const [, tagline] = read("skills", name, "agents", "openai.yaml").match(/short_description: "(.+)"/);
    assert.ok(readme.includes(`| [\`${name}\`](skills/${name}) | ${tagline} |`), `the README lists it as "${tagline}"`);
  });
}

test("recommended skills are fixed to one commit and credited", () => {
  for (const { source, skills, ref } of recommended) {
    assert.match(ref, /^[0-9a-f]{40}$/, `${source} has a full commit`);
    for (const skill of skills) {
      assert.match(readme, new RegExp(`\\| \\[\`${skill}\`\\]\\(https://github\\.com/${source}/tree/${ref}/[^)]*${skill}\\) \\| \\[.+\\]\\(https://github\\.com/${source}\\) \\| .+ \\|`));
      assert.ok(!own.includes(skill), `${skill} is linked, not copied`);
    }
  }
});

test("the installer asks for every skill, at the listed version, and passes flags on", () => {
  const lines = execFileSync(process.execPath, [join(root, "install.mjs"), "--dry-run", "-g"], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(lines, [
    "npx -y skills@latest add klhong124/skills --skill * -y -g",
    ...recommended.map(({ source, skills, ref }) => `npx -y skills@latest add ${source}@${ref} --skill ${skills.join(" ")} -y -g`),
  ]);
});

test("both copies of list-skills.mjs are the same", () => {
  assert.equal(read("skills/skills-reminder/scripts/list-skills.mjs"), read("skills/skills-manager/scripts/list-skills.mjs"));
});
