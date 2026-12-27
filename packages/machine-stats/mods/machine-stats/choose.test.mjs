// node --test packages/machine-stats/mods/machine-stats/choose.test.mjs
// choose.js drawn with stand-ins that keep each element's children, id, label and handlers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

const ELEMENT = `const el = (eid) => {
  const kids = [];
  const self = new Proxy(function () {}, { get: (_t, k) => {
    if (k === "then") return undefined;
    if (k === "kids") return kids;
    if (k === "eid") return eid;
    if (k in _t) return _t[k];
    return (...a) => {
      if (k === "child" || k === "trigger" || k === "content") kids.push(a[0]);
      else if (k === "children") kids.push(...a[0]);
      else if (k === "when" && a[0]) a[1](self);
      else _t[k] = a[0];
      return self;
    };
  } });
  return self;
};`;
const STUBS = {
  herdr: `const h = () => globalThis.__herdr;
    export const machines = () => h().machines;
    export const shared = (k) => h().shared[k];
    export const setShared = (k, v) => { h().shared[k] = v; };
    export const closeOverlay = () => {};
    export const theme = () => ({});`,
  "gpui-kit": `${ELEMENT} export const div = el, svg = el; export class View {}`,
  "gpui-base": `${ELEMENT} export const v_flex = el, h_flex = el, Button = { new: el }, Checkbox = { new: el };`,
};
const hooks = `const STUBS = ${JSON.stringify(STUBS)};
export async function resolve(spec, ctx, next) {
  if (Object.hasOwn(STUBS, spec)) return { url: "data:text/javascript," + encodeURIComponent(STUBS[spec]), shortCircuit: true };
  return next(spec, ctx);
}`;
register("data:text/javascript," + encodeURIComponent(hooks));

const { chooseMachines, SHOWN_KEY } = await import("./choose.js");
const { machine } = await import("./alias.js");

const nodes = (node) => (node == null || node === false || typeof node === "string" ? []
  : Array.isArray(node.kids) ? [node, ...node.kids.flatMap(nodes)] : []);
const boxes = (tree) => nodes(tree).filter((n) => n.eid?.startsWith("stats-machine-"));

test("the chooser masks remote names while names are hidden, and still writes the real keys", () => {
  globalThis.__herdr = {
    machines: [{ name: "box", layout: "ready" }],
    shared: { "names.hidden": true, [SHOWN_KEY]: { box: false } },
  };
  const rows = boxes(chooseMachines({}));
  assert.deepEqual(rows.map((r) => r.eid), ["stats-machine-local", "stats-machine-box"]);
  assert.deepEqual(rows.map((r) => r.accessibility_label), ["This computer", machine("box")]);
  assert.notEqual(rows[1].accessibility_label, "box", "the real machine name isn't drawn");
  assert.deepEqual(rows.map((r) => r.checked), [true, false]);

  rows[1].on_change(true, { notify() {} });
  assert.equal(globalThis.__herdr.shared[SHOWN_KEY].box, undefined, "ticking uses the real key");
  rows[0].on_change(false, { notify() {} });
  assert.equal(globalThis.__herdr.shared[SHOWN_KEY][""], false, "unticking this computer uses the empty key");
});

test("the chooser draws real names when names are shown", () => {
  globalThis.__herdr = { machines: [{ name: "box", layout: "ready" }], shared: {} };
  const rows = boxes(chooseMachines({}));
  assert.deepEqual(rows.map((r) => r.accessibility_label), ["This computer", "box"]);
});
