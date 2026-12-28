const SKIP_INPUT_TYPES = new Set([
  "password",
  "email",
  "hidden",
  "file",
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "image",
  "range",
  "color",
  "date",
  "datetime-local",
  "month",
  "week",
  "time",
  "number"
]);

function capsEnabled() {
  return document.documentElement?.dataset?.caps === "1";
}

function shouldUppercaseField(el) {
  if (!el || el.disabled || el.readOnly) return false;
  const tag = String(el.tagName || "").toUpperCase();
  if (tag === "TEXTAREA") return true;
  if (tag !== "INPUT") return false;
  const type = String(el.getAttribute("type") || "text").toLowerCase();
  if (SKIP_INPUT_TYPES.has(type)) return false;
  const name = `${el.getAttribute("name") || ""} ${el.getAttribute("id") || ""} ${el.getAttribute("autocomplete") || ""}`.toLowerCase();
  if (/(password|email|otp|token)/.test(name)) return false;
  return true;
}

function setNativeValue(el, next) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor?.set) descriptor.set.call(el, next);
  else el.value = next;
}

function uppercaseField(el) {
  if (!capsEnabled() || !shouldUppercaseField(el)) return;
  const current = String(el.value ?? "");
  const next = current.toUpperCase();
  if (current === next) return;
  const start = el.selectionStart;
  const end = el.selectionEnd;
  setNativeValue(el, next);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  try {
    if (typeof start === "number" && typeof end === "number") el.setSelectionRange(start, end);
  } catch {
    // Some input types do not support selection ranges.
  }
}

export function setCapsMode(enabled) {
  document.documentElement.dataset.caps = enabled ? "1" : "0";
}

export function installForceCaps() {
  let composing = false;

  const onCompositionStart = () => {
    composing = true;
  };
  const onCompositionEnd = (event) => {
    composing = false;
    uppercaseField(event.target);
  };
  const onInput = (event) => {
    if (composing) return;
    uppercaseField(event.target);
  };

  document.addEventListener("compositionstart", onCompositionStart, true);
  document.addEventListener("compositionend", onCompositionEnd, true);
  document.addEventListener("input", onInput, true);

  return () => {
    document.removeEventListener("compositionstart", onCompositionStart, true);
    document.removeEventListener("compositionend", onCompositionEnd, true);
    document.removeEventListener("input", onInput, true);
  };
}
