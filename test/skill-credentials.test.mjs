// What the skills say about where the CLI's credentials are kept, and that analytics are apart from the posting steps
// (2026-12-11).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const read = (file) => readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8").replaceAll("\r\n", "\n");

describe("where the CLI's credentials are kept", () => {
  const skills = ["SKILL.md", "skills/ihateposting/SKILL.md", "plugins/claude-ihateposting/skills/ihateposting/SKILL.md"];

  for (const file of skills)
    it(`${file} says it right under the sign-in instruction`, () => {
      const section = read(file).split("If not authenticated,")[1]?.split("\n## ")[0] ?? "";
      assert.match(section, /\*\*Credentials are kept where the CLI runs\.\*\*/);
      assert.match(section, /does \*\*not\*\* sign the CLI in: the two sign-ins are separate\./);
      assert.match(section, /When `auth:status` prints `Not authenticated`/);
      assert.match(section, /counts only from the next run/);
    });

  it("quotes the words auth:status really prints, and the file the sign-in is really saved in", () => {
    assert.match(read("src/commands/auth.mjs"), /"❌ Not authenticated\."/);
    assert.match(read("SKILL.md"), /A saved sign-in \(`~\/\.ihateposting\/credentials\.json`\)/);
  });
});

describe("the guides", () => {
  it("says in the README, under Authentication, where the sign-in details are kept", () => {
    const section = read("README.md").split("\n## Authentication\n")[1]?.split("\n## ")[0] ?? "";
    assert.match(section, /both ways count only on the machine, or in the session, where the CLI runs\./);
    assert.match(section, /does not sign the CLI in\./);
    assert.match(section, /it does not mean your key or your connector has expired\./);
  });

  for (const file of ["README.md", "SKILL.md", "skills/ihateposting/SKILL.md", "plugins/claude-ihateposting/skills/ihateposting/SKILL.md"])
    it(`${file} says when removing every attachment is refused`, () => {
      assert.match(read(file), /or a scheduled post on a platform that requires media/);
      assert.doesNotMatch(read(file), /platform's rules refuse/);
    });
});

describe("the DeepSeek skill's analytics", () => {
  it("are a section of their own after the posting steps, saying nothing is written or scheduled for them", () => {
    const skill = read("plugins/dsh-ihateposting/lib/skill.js");
    const [steps, after] = skill.split("\n## Analytics\n");
    assert.ok(after, "no Analytics section");
    assert.match(steps, /\n## 5\. Review and adjust\n/);
    assert.doesNotMatch(steps, /AnalyticsTool/, "the analytics tools are still among the posting steps");
    const section = after.split("\n## ")[0];
    assert.match(section, /do not\nwrite or schedule anything\./);
    assert.match(section, /integrationAnalyticsTool/);
    assert.match(section, /postAnalyticsTool/);
  });
});
