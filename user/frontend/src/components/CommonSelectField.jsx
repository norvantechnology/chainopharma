import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconChevronRight, Search } from "./ui/AppIcons.jsx";
import "./CommonSelectField.css";

function norm(v) {
  return String(v ?? "").trim().toLowerCase();
}

function optionMatches(option, query) {
  if (!query) return true;
  const blob = `${option?.label ?? ""} ${option?.value ?? ""}`;
  return norm(blob).includes(query);
}

export default function CommonSelectField({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  disabled = false,
  className = "",
  onFocus,
  autoOpenOnFocus = false,
  includePlaceholder = true,
  /** Tooltip / accessibility: full label for the current value (defaults to matching option label). */
  title: titleProp,
  ariaLabel
}) {
  const listId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [menuStyle, setMenuStyle] = useState(null);

  const selected = (options || []).find((o) => String(o.value) === String(value ?? ""));
  const selectedLabel = selected?.label;
  const hasValue = selected != null && String(selectedLabel ?? "").trim() !== "";
  const shownLabel = hasValue ? String(selectedLabel) : placeholder;
  const title = titleProp ?? (hasValue ? String(selectedLabel) : undefined);

  const rows = useMemo(() => {
    const q = norm(query);
    const list = [];
    if (includePlaceholder && optionMatches({ value: "", label: placeholder }, q)) {
      list.push({ value: "", label: placeholder, placeholder: true });
    }
    for (const option of options || []) {
      if (optionMatches(option, q)) list.push(option);
    }
    return list;
  }, [includePlaceholder, options, placeholder, query]);

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    setQuery("");
    setHighlight(0);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus?.());
    }
  }

  function openMenu() {
    if (disabled) return;
    setQuery("");
    const currentIdx = (() => {
      const all = [];
      if (includePlaceholder) all.push({ value: "" });
      all.push(...(options || []));
      const idx = all.findIndex((o) => String(o.value) === String(value ?? ""));
      return idx >= 0 ? idx : 0;
    })();
    setHighlight(currentIdx);
    setOpen(true);
  }

  function choose(next) {
    onChange?.(next == null ? "" : String(next));
    closeMenu(true);
  }

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const r = trigger.getBoundingClientRect();
      const width = Math.max(r.width, 220);
      const left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - width - 8));
      const spaceBelow = window.innerHeight - r.bottom - 8;
      const spaceAbove = r.top - 8;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(140, Math.min(280, openUp ? spaceAbove : spaceBelow));
      setMenuStyle({
        position: "fixed",
        left,
        width,
        zIndex: 640,
        maxHeight,
        ...(openUp
          ? { bottom: window.innerHeight - r.top + 4, top: "auto" }
          : { top: r.bottom + 4, bottom: "auto" })
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => searchRef.current?.focus?.());
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDoc(e) {
      const t = e.target;
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      closeMenu(false);
    }
    function onKey(e) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    }
    document.addEventListener("mousedown", onDoc, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDoc, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  useEffect(() => {
    if (highlight >= rows.length) setHighlight(0);
  }, [rows.length, highlight]);

  function onTriggerKeyDown(e) {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      openMenu();
      return;
    }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      setQuery(e.key);
      setHighlight(0);
      setOpen(true);
    }
  }

  function onSearchKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(rows.length - 1, h + 1));
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      const row = rows[highlight];
      if (row) choose(row.value);
      return;
    }
    if (e.key === "Tab") {
      closeMenu(false);
    }
  }

  const menu =
    open && !disabled && typeof document !== "undefined"
      ? createPortal(
          <div ref={menuRef} className="csfMenu" style={menuStyle || undefined} role="presentation">
            <label className="csfSearch">
              <Search size={15} strokeWidth={2.25} aria-hidden="true" />
              <input
                ref={searchRef}
                className="csfSearchInput"
                value={query}
                placeholder="Search…"
                aria-label="Search options"
                aria-controls={listId}
                autoComplete="off"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                onKeyDown={onSearchKeyDown}
              />
            </label>
            <div id={listId} className="csfOptions" role="listbox" aria-label={ariaLabel || placeholder || "Options"}>
              {rows.length === 0 ? (
                <div className="csfEmpty">No matching options</div>
              ) : (
                rows.map((row, idx) => {
                  const selectedRow = String(row.value) === String(value ?? "");
                  return (
                    <button
                      type="button"
                      key={`${String(row.value)}-${idx}`}
                      className={`csfOption${idx === highlight ? " csfOption_active" : ""}${selectedRow ? " csfOption_selected" : ""}${row.placeholder ? " csfOption_placeholder" : ""}`}
                      role="option"
                      aria-selected={selectedRow ? "true" : "false"}
                      onMouseEnter={() => setHighlight(idx)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(row.value)}
                    >
                      {row.label}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={`csf ${open ? "csf_open" : ""} ${disabled ? "csf_disabled" : ""} ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="csfSelect"
        data-csf-trigger="1"
        disabled={disabled}
        title={title}
        aria-label={ariaLabel || title || placeholder || "Select"}
        aria-haspopup="listbox"
        aria-expanded={open ? "true" : "false"}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? closeMenu(true) : openMenu())}
        onFocus={(e) => {
          onFocus?.(e);
          if (!autoOpenOnFocus || disabled || open) return;
          openMenu();
        }}
        onKeyDown={onTriggerKeyDown}
      >
        <span className={`csfSelectLabel${hasValue ? "" : " csfSelectLabel_placeholder"}`}>{shownLabel}</span>
      </button>
      <span className="csfChevron" aria-hidden="true">
        <IconChevronRight />
      </span>
      {menu}
    </div>
  );
}
