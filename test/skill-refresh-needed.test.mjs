// The skill's note on the channel list's `refreshNeeded` field (2026-12-28, owner's "Add refreshNeeded too"), and that the command prints the server's answer as it
// is, so the field needs no change in the program. A post to such a channel is accepted and fails at its time (owner, 2026-12-28).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { KEY, run, startFakeApi } from "./helpers.mjs";

const read = (file) => readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8").replaceAll("\r\n", "\n");
const SKILLS = ["SKILL.md", "skills/ihateposting/SKILL.md", "plugins/claude-ihateposting/skills/ihateposting/SKILL.md"];
const paragraph = (file) => read(file).split("\nEach channel in `integrations:list` has a `refreshNeeded`")[1]?.split("\n\n")[0] ?? "";

describe("the skill's note on refreshNeeded", () => {
  for (const file of SKILLS) {
    it(`${file} has it once, under Integration Discovery and before reconnectSuggested`, () => {
      const text = read(file);
      assert.equal(text.split("refreshNeeded").length - 1, 1, "the field is named once");
      const section = text.split("### Integration Discovery\n")[1]?.split("\n### Creating Posts")[0] ?? "";
      assert.ok(section.indexOf("`refreshNeeded` boolean") >= 0, "not in the section");
      assert.ok(section.indexOf("`refreshNeeded` boolean") < section.indexOf("`reconnectSuggested: true`"));
      assert.doesNotMatch(text, /needsReconnect/, "the old name is gone from the server");
    });

    it(`${file} says what really happens to a post for such a channel, and the same for a disabled one`, () => {
      const note = paragraph(file);
      assert.match(note, /the channel is disconnected/);
      assert.match(note, /posts to it are accepted, but those that come due before the user reconnects it in iHatePosting fail and are not retried/);
      assert.match(note, /The same goes for `disabled`, until the user enables the channel/);
      assert.doesNotMatch(note, /is refused/);
      // The reference program's name stays out of the skill's words; built from two pieces so this file does not name it either.
      assert.doesNotMatch(note, new RegExp("Post" + "iz", "i"));
      assert.doesNotMatch(note, /\$\{/, "a ${...} in the Claude plugin's copy is read as a variable by the directory's scan");
    });
  }

  it("is the same words in all three copies", () => {
    const [first, ...rest] = SKILLS.map(paragraph);
    assert.ok(first, "no paragraph");
    for (const other of rest) assert.equal(other, first);
  });

  it("is in the CHANGELOG under the version that added it (1.1.4)", () => {
    const entry = read("CHANGELOG.md").split("## [1.1.4]")[1]?.split("\n## [")[0] ?? "";
    assert.match(entry, /`refreshNeeded` on each channel of `integrations:list`/);
    assert.match(entry, /No CLI change/);
  });
});

describe("integrations:list prints refreshNeeded without any change in the program", () => {
  let api;
  before(async () => {
    api = await startFakeApi(() => ({ body: [{ id: "c1", name: "One", refreshNeeded: true }, { id: "c2", name: "Two", refreshNeeded: false }] }));
  });
  after(() => api.close());

  it("shows true and false as the server sent them", async () => {
    const { code, stdout } = await run(["integrations:list"], { env: { IHATEPOSTING_API_KEY: KEY, IHATEPOSTING_API_URL: api.url } });
    assert.equal(code, 0);
    const [header, ...json] = stdout.split("\n");
    assert.equal(header, "🔌 Connected Integrations:");
    assert.deepEqual(JSON.parse(json.join("\n")).map((c) => c.refreshNeeded), [true, false]);
  });
});
