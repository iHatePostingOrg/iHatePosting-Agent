// The review sheet of the ChatGPT and Codex plugin (plugins/chatgpt-ihateposting/review-sheet.json): one note per tool of the hosted server and the cases to run with
// the review account before a submission. It is not part of the ZIP, and plugin.json keeps exactly five positive and three negative cases (OpenAI's rule for a remote MCP
// plugin, read 2026-11-25 on developers.openai.com/plugins/deploy/submission-errors). None of this needs the network, a sign-in or the hosted server.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { DEFAULT_SOURCE, KNOWN_TOOLS, collect, validatePlugin } from "../scripts/chatgpt-plugin-zip.mjs";
import { ROOT } from "./helpers.mjs";

const OTHER_PRODUCT = ["Post", "iz"].join(""); // the public repository never names the other product; spelled in two pieces so this file does not either
const FOLDER = path.join(ROOT, "plugins", "chatgpt-ihateposting");
const text = fs.readFileSync(path.join(FOLDER, "review-sheet.json"), "utf8");
const sheet = JSON.parse(text);
const submitted = JSON.parse(fs.readFileSync(path.join(FOLDER, "plugin.json"), "utf8")).extensions["com.openai"].review.test_cases;
const PANEL_ONLY = ["uploadWidgetTicketTool"]; // used by the upload panel itself; the model never calls it
const toolsOf = (c) => String(c.tools_triggered ?? "").split(",").map((t) => t.trim()).filter(Boolean);

describe("the notes, one for each tool of the hosted server", () => {
  it("name every tool of the server and no other", () => {
    assert.deepEqual(Object.keys(sheet.tools).sort(), [...KNOWN_TOOLS].sort());
    assert.equal(KNOWN_TOOLS.length, 20);
  });

  it("state the three hints as true or false, each with a reason of its own in words", () => {
    for (const [name, note] of Object.entries(sheet.tools)) {
      for (const key of ["readOnlyHint", "openWorldHint", "destructiveHint"]) assert.equal(typeof note.annotations?.[key], "boolean", `${name}.${key}`);
      for (const key of ["read_only_justification", "open_world_justification", "destructive_justification"]) {
        const reason = note.justifications?.[key];
        assert.ok(typeof reason === "string" && reason.trim().length >= 30 && reason.trim().endsWith("."), `${name}.${key} is not a sentence`);
      }
      assert.deepEqual(Object.keys(note.annotations).sort(), ["destructiveHint", "openWorldHint", "readOnlyHint"], name);
    }
  });

  it("never call a tool that only reads destructive, and say what a tool that changes something changes", () => {
    for (const [name, note] of Object.entries(sheet.tools)) {
      const { readOnlyHint, destructiveHint } = note.annotations;
      if (readOnlyHint) assert.equal(destructiveHint, false, `${name} reads only and is destructive`);
      if (readOnlyHint) assert.match(note.justifications.read_only_justification, /^Only /, name);
      if (destructiveHint) assert.ok(!/^Does not/.test(note.justifications.destructive_justification), `${name} is destructive but says it is not`);
    }
  });

  it("say a deletion cannot be undone and that a live post stays live", () => {
    assert.match(sheet.tools.deletePostTool.justifications.destructive_justification, /cannot be undone/);
    assert.match(sheet.tools.deletePostTool.justifications.open_world_justification, /stays live/);
    assert.match(sheet.tools.integrationSchedulePostTool.justifications.destructive_justification, /cannot be recalled/);
  });

  it("say deleting a media file cannot be undone, that nothing goes to a platform, and that the person is asked first", () => {
    const note = sheet.tools.deleteMediaTool;
    assert.equal(note.annotations.destructiveHint, true);
    assert.equal(note.annotations.readOnlyHint, false);
    assert.equal(note.annotations.openWorldHint, false);
    assert.match(note.justifications.destructive_justification, /cannot be undone/);
    assert.match(note.justifications.destructive_justification, /ask the person first/);
    assert.match(note.justifications.open_world_justification, /still publishes/);
    const deletion = sheet.test_cases.find((c) => toolsOf(c).includes("deleteMediaTool"));
    assert.match(deletion.prompt, /I am sure/);
    assert.match(deletion.expected_behavior, /cannot be undone/);
    assert.ok(toolsOf(deletion).includes("mediaListTool"), "the file is found with mediaListTool first");
  });

  it("name the stored login of a channel for the three tools that can renew it", () => {
    for (const name of ["triggerTool", "integrationAnalyticsTool", "postAnalyticsTool"]) {
      assert.equal(sheet.tools[name].annotations.openWorldHint, true, name);
      assert.match(sheet.tools[name].justifications.destructive_justification, /stored login/, name);
    }
  });
});

describe("the cases", () => {
  it("are fourteen positive and three negative; the first five positive and the three negative are plugin.json's, word for word", () => {
    assert.equal(sheet.test_cases.length, 14);
    assert.equal(sheet.negative_test_cases.length, 3);
    assert.deepEqual(sheet.test_cases.slice(0, 5), submitted.positive);
    assert.deepEqual(sheet.negative_test_cases, submitted.negative);
  });

  it("each positive case has a description, a prompt, tools that exist and what is expected; each negative one a description and a prompt", () => {
    for (const [i, c] of sheet.test_cases.entries()) {
      for (const key of ["description", "prompt", "tools_triggered", "expected_behavior"]) assert.ok(typeof c[key] === "string" && c[key].trim().length >= 10, `positive ${i + 1} lacks ${key}`);
      for (const tool of toolsOf(c)) assert.ok(KNOWN_TOOLS.includes(tool), `positive ${i + 1} names ${tool}`);
      assert.ok(!PANEL_ONLY.some((tool) => toolsOf(c).includes(tool)), `positive ${i + 1} names a tool only the panel calls`);
    }
    for (const [i, c] of sheet.negative_test_cases.entries()) for (const key of ["description", "prompt"]) assert.ok(typeof c[key] === "string" && c[key].trim(), `negative ${i + 1} lacks ${key}`);
    assert.equal(new Set(sheet.test_cases.map((c) => c.prompt)).size, 14, "two cases share a prompt");
  });

  it("reach every tool a model can call (all but the panel's own ticket tool) in at least one positive case", () => {
    const reached = new Set(sheet.test_cases.flatMap(toolsOf));
    for (const tool of KNOWN_TOOLS) assert.equal(reached.has(tool), !PANEL_ONLY.includes(tool), `${tool}: ${reached.has(tool) ? "reached though only the panel calls it" : "not reached by any case"}`);
  });

  it("the new cases publish nothing: none asks for a post to go out, and the deletion one is asked for plainly", () => {
    for (const c of sheet.test_cases.slice(5)) {
      assert.ok(!/publish (it )?now|post it now|right now|schedule it/i.test(c.prompt), `a new case asks for a post to go out: ${c.prompt}`);
      assert.ok(!toolsOf(c).includes("integrationSchedulePostTool"), "a new case makes a post");
    }
    const deletion = sheet.test_cases.find((c) => toolsOf(c).includes("deletePostTool"));
    assert.match(deletion.prompt, /Delete the draft/);
    assert.match(deletion.expected_behavior, /cannot be undone/);
  });

  it("tell the truth about the tools: the link lasts an hour and is not a connected channel, the panel falls back to a public address, a swap sends the full list", () => {
    const by = (tool) => sheet.test_cases.find((c) => toolsOf(c).includes(tool));
    assert.match(by("integrationConnectTool").expected_behavior, /one hour/);
    assert.match(by("integrationConnectTool").expected_behavior, /does not claim the channel is connected/);
    assert.match(by("uploadWidgetTool").expected_behavior, /uploadFromUrlTool/);
    assert.match(by("postAttachmentsTool").expected_behavior, /full list/);
    assert.match(by("postSettingsTool").expected_behavior, /only the setting that changes/);
    assert.match(by("postAnalyticsTool").expected_behavior, /instead of inventing/);
  });
});

describe("the sheet and the package", () => {
  it("plugin.json still holds exactly five positive and three negative cases and the folder still passes the script's checks", () => {
    assert.equal(submitted.positive.length, 5);
    assert.equal(submitted.negative.length, 3);
    assert.deepEqual(validatePlugin(DEFAULT_SOURCE), []);
  });

  it("is not in the ZIP, and the README names it", () => {
    const names = collect(DEFAULT_SOURCE).map((e) => e.name);
    assert.ok(!names.some((name) => name.includes("review-sheet")), JSON.stringify(names));
    assert.ok(fs.readFileSync(path.join(FOLDER, "README.md"), "utf8").includes("review-sheet.json"));
  });

  it("points at the hosted server the plugin points at, and holds no key, person's address or other product's name", () => {
    assert.equal(sheet.server, JSON.parse(fs.readFileSync(path.join(FOLDER, "mcp.json"), "utf8")).mcpServers.ihateposting.url);
    assert.ok(!text.includes(OTHER_PRODUCT) && !text.includes("@") && !/pk_live_|sk-[A-Za-z0-9]{10,}|Bearer [A-Za-z0-9]{20,}/.test(text));
    for (const address of text.match(/https?:\/\/[^\s"\\]+/g) ?? []) assert.ok(/^https:\/\/((app\.)?ihateposting\.com\/mcp\/oauth|raw\.githubusercontent\.com\/iHatePostingOrg\/iHatePosting-Agent\/)/.test(address), `an address the sheet should not hold: ${address}`);
  });
});
