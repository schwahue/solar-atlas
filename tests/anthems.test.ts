import assert from "node:assert/strict";
import test from "node:test";
import { createAnthemPlayer } from "../src/anthems.ts";

test("the anthem player retries, cleans up on close and ignores a previous close after reopening", (t) => {
  const calls: string[] = [];
  const audio = {
    src: "",
    onerror() {},
    pause() { calls.push("pause"); },
    load() { calls.push("load"); },
    hasAttribute(name: string) { return Object.hasOwn(this, name); },
    removeAttribute(name: string) { Reflect.deleteProperty(this, name); },
  };
  const nodes = {
    audio,
    "#anthem-heading": { textContent: "" },
    "#anthem-title": { textContent: "" },
    '[role="status"]': { hidden: true },
    "#retry-audio": { onclick() {} },
  };
  const dialog = {
    open: false,
    showModal() { this.open = true; },
    onclose() {},
    querySelector(selector: keyof typeof nodes) { return nodes[selector]; },
  };
  Object.assign(globalThis, {
    document: { querySelector: () => dialog },
    HTMLDialogElement: { prototype: { closedBy: "any" } },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "HTMLDialogElement");
  });

  const player = createAnthemPlayer();
  player.open("France");
  assert.equal(dialog.open, false);
  player.open("East Timor");
  assert.equal(dialog.open, true);
  assert.equal(nodes["#anthem-heading"].textContent, "Timor-Leste");
  assert.equal(nodes["#anthem-title"].textContent, "Pátria");
  assert.equal(audio.src, "/assets/anthems/tl.mp3");
  audio.onerror();
  assert.equal(nodes['[role="status"]'].hidden, false);
  nodes["#retry-audio"].onclick();
  assert.equal(nodes['[role="status"]'].hidden, true);
  assert.deepEqual(calls, ["load"]);

  dialog.open = false;
  player.open("Singapore");
  dialog.onclose(); // The previous dialog's queued close event arrives now.
  assert.equal(audio.src, "/assets/anthems/sg.mp3");
  assert.deepEqual(calls, ["load"]);
  dialog.open = false;
  dialog.onclose();
  assert.equal(audio.hasAttribute("src"), false);
  assert.deepEqual(calls, ["load", "pause", "load"]);
  audio.onerror();
  assert.equal(nodes['[role="status"]'].hidden, true);
  player.open("Laos");
  assert.equal(dialog.open, true);
  assert.equal(audio.src, "/assets/anthems/la.mp3");
});
