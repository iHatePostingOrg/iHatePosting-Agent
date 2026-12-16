// The skill's note on the channel list's `reconnectSuggested` field (2026-12-16, owner's "Prepare it", the reference program's agent skill having
// documented the same field two days before), and that the command prints the server's answer as it is, so the field needs no change in the program.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { KEY, run, startFakeApi } from "./helpers.mjs";

const read = (file) => readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8").replaceAll("\r\n", "\n");
const SKILLS = ["SKILL.md", "skills/ihateposting/SKILL.md", "plugins/claude-ihateposting/skills/ihateposting/SKILL.md"];

describe("the skill's note on reconnectSuggested", () => {
  for (const file of SKILLS) {
    it(`${file} has it once, under Integration Discovery and before Creating Posts`, () => {
      const text = read(file);
      assert.equal(text.split("reconnectSuggested").length - 1, 1, "the field is named once");
      const section = text.split("### Integration Discovery\n")[1]?.split("\n### Creating Posts")[0] ?? "";
      assert.match(section, /`integrations:list` answer can carry `reconnectSuggested: true`/);
    });

    it(`${file} says the channel still publishes, that it is a tip and not a failure, and where the person sees what a reconnect adds`, () => {
      const note = read(file).split("### Integration Discovery\n")[1]?.split("\n### Creating Posts")[0] ?? "";
      assert.match(note, /is healthy and still publishes/);
      assert.match(note, /Treat it as a tip, not a failure: carry on posting, mention it to the person/);
      assert.match(note, /amber ↻ on that channel's picture/);
      assert.doesNotMatch(note, /\$\{/, "a ${...} in the Claude plugin's copy is read as a variable by the directory's scan");
    });
  }

  it("is the same words in all three copies", () => {
    const [first, ...rest] = SKILLS.map((file) => read(file).split("\nA channel in the `integrations:list` answer")[1]?.split("\n### Creating Posts")[0]);
    assert.ok(first, "no paragraph");
    for (const other of rest) assert.equal(other, first);
  });

  it("is in the CHANGELOG under the package's own version, and that version is the program's", () => {
    const version = JSON.parse(read("package.json")).version;
    const changelog = read("CHANGELOG.md");
    const entry = changelog.split(`## [${version}]`)[1]?.split("\n## [")[0] ?? "";
    assert.match(entry, /`reconnectSuggested` field on each channel of `integrations:list`/);
    assert.match(entry, /No CLI change/);
  });
});

describe("integrations:list prints the field without any change in the program", () => {
  let api;
  before(async () => {
    api = await startFakeApi(() => ({ body: [{ id: "c1", name: "One", reconnectSuggested: true }, { id: "c2", name: "Two", reconnectSuggested: false }] }));
  });
  after(() => api.close());

  it("shows true and false as the server sent them", async () => {
    const { code, stdout } = await run(["integrations:list"], { env: { IHATEPOSTING_API_KEY: KEY, IHATEPOSTING_API_URL: api.url } });
    assert.equal(code, 0);
    const [header, ...json] = stdout.split("\n");
    assert.equal(header, "🔌 Connected Integrations:");
    const list = JSON.parse(json.join("\n"));
    assert.deepEqual(list.map((c) => c.reconnectSuggested), [true, false]);
  });
});
