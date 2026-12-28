import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, IconChevronLeft, IconChevronRight } from "./ui/AppIcons.jsx";
import { expiryMonthEndYmd, formatExpiryMonthYear, parseExpiryMonthYear } from "../utils/expiryMonth.js";
import "./CommonDatePicker.css";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const POPOVER_WIDTH = 292;
const POPOVER_HEIGHT = 280;
const VIEWPORT_MARGIN = 8;

function computePopoverPosition(triggerRect) {
  if (!triggerRect) return { top: 0, left: 0 };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const spaceBelow = Math.max(0, vh - triggerRect.bottom - VIEWPORT_MARGIN - 6);
  const spaceAbove = Math.max(0, triggerRect.top - VIEWPORT_MARGIN - 6);
  const openUp = spaceBelow < POPOVER_HEIGHT && spaceAbove > spaceBelow;
  let top = openUp ? triggerRect.top - POPOVER_HEIGHT - 6 : triggerRect.bottom + 6;
  if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN;
  if (top + POPOVER_HEIGHT > vh - VIEWPORT_MARGIN) top = Math.max(VIEWPORT_MARGIN, vh - POPOVER_HEIGHT - VIEWPORT_MARGIN);
  let left = triggerRect.left;
  if (left + POPOVER_WIDTH > vw - VIEWPORT_MARGIN) left = Math.max(VIEWPORT_MARGIN, vw - POPOVER_WIDTH - VIEWPORT_MARGIN);
  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN;
  return { top, left };
}

export default function CommonMonthYearPicker({
  value,
  onChange,
  placeholder = "MM/YYYY",
  ariaLabel = "Expiry month and year",
  className = "",
  disabled = false
}) {
  const selected = useMemo(() => {
    const ymd = parseExpiryMonthYear(value) || "";
    const m = ymd.match(/^(\d{4})-(\d{2})-/);
    return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
  }, [value]);
  const today = useMemo(() => new Date(), []);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => formatExpiryMonthYear(value));
  const [focused, setFocused] = useState(false);
  const [viewYear, setViewYear] = useState(selected?.year || today.getFullYear());
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const wrapRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    if (focused) return;
    setText(formatExpiryMonthYear(value));
  }, [value, focused]);

  useEffect(() => {
    if (!selected) return;
    setViewYear(selected.year);
  }, [selected]);

  const updatePosition = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    setPos(computePopoverPosition(el.getBoundingClientRect()));
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    const onReflow = () => updatePosition();
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    function inside(e) {
      const path = typeof e.composedPath === "function" ? e.composedPath() : [];
      if (path.length) {
        if (wrapRef.current && path.includes(wrapRef.current)) return true;
        if (popoverRef.current && path.includes(popoverRef.current)) return true;
      }
      const t = e.target;
      return Boolean(wrapRef.current?.contains(t) || popoverRef.current?.contains(t));
    }
    function onDocClick(e) {
      if (!inside(e)) setOpen(false);
    }
    function onDocKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("click", onDocClick, true);
    document.addEventListener("keydown", onDocKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick, true);
      document.removeEventListener("keydown", onDocKeyDown);
    };
  }, [open]);

  function typedExpiryReady(raw) {
    const s = String(raw || "").trim();
    return (
      /^\d{1,2}[\/.\-]\d{4}$/.test(s) ||
      /^\d{4}-\d{1,2}$/.test(s) ||
      /^\d{6}$/.test(s) ||
      /^\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}$/.test(s)
    );
  }

  function commitText(raw, { restoreInvalid = true } = {}) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) {
      onChange?.("");
      setText("");
      return true;
    }
    const ymd = parseExpiryMonthYear(trimmed);
    if (!ymd) {
      if (restoreInvalid) setText(formatExpiryMonthYear(value));
      return false;
    }
    onChange?.(ymd);
    setText(formatExpiryMonthYear(ymd));
    setViewYear(Number(ymd.slice(0, 4)));
    return true;
  }

  function openPicker() {
    if (disabled) return;
    commitText(text, { restoreInvalid: false });
    const parsed = parseExpiryMonthYear(text);
    if (parsed) setViewYear(Number(parsed.slice(0, 4)));
    else if (selected) setViewYear(selected.year);
    setOpen((v) => !v);
  }

  function pickMonth(monthIndex) {
    if (disabled) return;
    const ymd = expiryMonthEndYmd(viewYear, monthIndex + 1);
    onChange?.(ymd);
    setText(formatExpiryMonthYear(ymd));
    setOpen(false);
  }

  function pickThisMonth() {
    if (disabled) return;
    const ymd = expiryMonthEndYmd(today.getFullYear(), today.getMonth() + 1);
    onChange?.(ymd);
    setText(formatExpiryMonthYear(ymd));
    setViewYear(today.getFullYear());
    setOpen(false);
  }

  function clearValue() {
    if (disabled) return;
    onChange?.("");
    setText("");
    setOpen(false);
  }

  const popoverNode = open ? (
    <div
      ref={popoverRef}
      className="cdpPopover"
      role="dialog"
      aria-label="Expiry month and year"
      style={{ top: pos.top, left: pos.left, width: POPOVER_WIDTH }}
    >
      <div className="cdpHeader">
        <button type="button" className="cdpNavBtn" onClick={() => setViewYear((y) => Number(y) - 1)} aria-label="Previous year">
          <IconChevronLeft />
        </button>
        <div className="cdpHeadMid">
          <span className="cdpHeadPill cdpHeadPill_on">{viewYear}</span>
        </div>
        <button type="button" className="cdpNavBtn" onClick={() => setViewYear((y) => Number(y) + 1)} aria-label="Next year">
          <IconChevronRight />
        </button>
      </div>
      <div className="cdpPanel" aria-label="Pick expiry month">
        <div className="cdpPanelGrid cdpPanelGrid_month">
          {MONTHS_SHORT.map((label, i) => {
            const on = selected && selected.year === viewYear && selected.month === i + 1;
            return (
              <button
                key={label}
                type="button"
                className={`cdpPanelChip ${on ? "cdpPanelChip_on" : ""}`.trim()}
                onClick={() => pickMonth(i)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="cdpFooter">
        <button type="button" className="cdpTodayBtn" onClick={pickThisMonth}>
          This month
        </button>
        <button type="button" className="cdpClearBtn" onClick={clearValue}>
          Clear
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div ref={wrapRef} className={`cdp cdp_typed ${className}`.trim()}>
      <input
        className={`cdpInput cdpInput_text ${!text ? "cdpInput_placeholder" : ""} ${open ? "cdpInput_open" : ""}`.trim()}
        value={text}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="off"
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const trimmed = next.trim();
          if (!trimmed) {
            onChange?.("");
            return;
          }
          if (!typedExpiryReady(trimmed)) return;
          const ymd = parseExpiryMonthYear(trimmed);
          if (!ymd) return;
          onChange?.(ymd);
          setViewYear(Number(ymd.slice(0, 4)));
        }}
        onBlur={() => {
          setFocused(false);
          commitText(text);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitText(text);
            setOpen(false);
          }
        }}
      />
      <button
        type="button"
        className="cdpInputIconBtn"
        aria-label="Open expiry month picker"
        disabled={disabled}
        onClick={openPicker}
      >
        <Calendar aria-hidden="true" size={18} strokeWidth={2.2} />
      </button>
      {popoverNode && typeof document !== "undefined" ? createPortal(popoverNode, document.body) : null}
    </div>
  );
}
