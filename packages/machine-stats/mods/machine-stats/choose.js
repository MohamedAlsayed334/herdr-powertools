// Small dialog for choosing which machines show stats. Opened by the palette entry and
// Ctrl+Shift+M. It writes shared "powertools.stats.machines", a map of machine name ("" is this
// computer) to false for the machines to hide; a missing or true entry means shown. The collector
// reads it in tick(), so a hidden machine loses its figures and is no longer polled, and any mod
// drawing from shared "machine-stats" stops showing its row without being edited.
import { div, svg } from "gpui-kit";
import { Button, Checkbox, h_flex, v_flex } from "gpui-base";
import { closeOverlay, machines, setShared, shared, theme } from "herdr";
import * as alias from "./alias.js";

export const SHOWN_KEY = "powertools.stats.machines";
const NONE = "#00000000";
const CHECK = "mods/workspace-chrome/check.svg";

function esc(t, close) {
  return Button.new("stats-choose-esc").accessibility_label("Close").tab_index(0).tab_stop(true)
    .on_click(close)
    .on_key_down((e, cx) => {
      if (e.key === "enter" || e.key === "space") cx.stop_propagation();
    })
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .flex_none().px(6).py(2).rounded(5).line_height(1.618)
    .hover((s) => s.bg(t.hover).text_color(t.foreground))
    .border_1().border_color(NONE).focus((s) => s.border_color(t.accent))
    .cursor_pointer().text_size(11).text_color(t.dim).child("Esc");
}

function row(t, key, label, on, toggle) {
  return Checkbox.new("stats-machine-" + (key || "local")).accessibility_label(label)
    .tab_index(0).tab_stop(true).checked(on)
    .on_change((checked, cx) => toggle(key, checked, cx))
    .on_key_down((e, cx) => {
      if (e.key === "enter" || e.key === "space") cx.stop_propagation();
    })
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .flex().items_center().justify_start().h(24).rounded(5)
    .hover((s) => s.bg(t.hover))
    .border_1().border_color(NONE).focus((s) => s.border_color(t.foreground))
    .cursor_pointer()
    .child(h_flex().h_full().min_w(0).px(4).gap(8).items_center()
      .child(h_flex().size(16).flex_none().items_center().justify_center().rounded(4)
        .border_1().border_color(on ? NONE : t.input)
        .when(on, (el) => el.bg(t.accent).text_color(t.accent_foreground).child(svg(CHECK).size(12))))
      .child(div().min_w(0).truncate().text_size(13).child(label)));
}

export function chooseMachines(overlay) {
  const t = theme();
  const pref = shared(SHOWN_KEY) ?? {};
  const hidden = shared("names.hidden") === true;
  const close = () => closeOverlay(overlay);
  const toggle = (key, on, cx) => {
    const next = { ...(shared(SHOWN_KEY) ?? {}) };
    if (on) delete next[key]; else next[key] = false;
    setShared(SHOWN_KEY, next);
    cx.notify();
  };
  const list = ["", ...machines().map((m) => m.name).filter(Boolean).sort()];
  return v_flex().id("stats-choose-machines").w(340).p(18).gap(12)
    .bg(t.popover).text_size(13).text_color(t.foreground)
    .child(h_flex().justify_between().items_center()
      .child(div().text_size(15).font_semibold().child("Choose machines"))
      .child(esc(t, close)))
    .child(div().text_size(11.5).text_color(t.dim).child("Hide a machine to stop its stats row and polling."))
    // While names are hidden, draw made-up machine labels (also in accessibility labels);
    // the real key stays for the preference and the row's id.
    .child(v_flex().gap(2).children(list.map((k) =>
      row(t, k, k ? (hidden ? alias.machine(k) : k) : "This computer", pref[k] !== false, toggle))));
}
