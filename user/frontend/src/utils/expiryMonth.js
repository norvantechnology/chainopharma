function pad2(n) {
  return String(n).padStart(2, "0");
}

function lastDayOfMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

/** Last calendar day of the expiry month, as YYYY-MM-DD. */
export function expiryMonthEndYmd(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12 || y < 1900 || y > 2200) return "";
  return `${y}-${pad2(m)}-${pad2(lastDayOfMonth(y, m))}`;
}

export function expiryMonthEndFromYmd(ymd) {
  const s = String(ymd || "").trim().slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  return expiryMonthEndYmd(Number(m[1]), Number(m[2]));
}

/** Display batch expiry as MM/YYYY. */
export function formatExpiryMonthYear(value) {
  const s = String(value || "").trim();
  const ymd = s.match(/^(\d{4})-(\d{2})(?:-\d{2})?/);
  if (ymd) return `${ymd[2]}/${ymd[1]}`;
  const parsed = parseExpiryMonthYear(s);
  if (!parsed) return "";
  const [y, m] = parsed.split("-");
  return `${m}/${y}`;
}

function expandYear(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  if (String(raw).length <= 2) return 2000 + n;
  return n;
}

/**
 * Accept MM/YYYY, MM-YYYY, MM.YYYY, MMYYYY, YYYY-MM, or a full date.
 * Returns month-end YYYY-MM-DD, or "" when the text is not a valid month/year.
 */
export function parseExpiryMonthYear(value) {
  const s = String(value || "").trim();
  if (!s) return "";

  let m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (m) return expiryMonthEndYmd(Number(m[1]), Number(m[2]));

  m = s.match(/^(\d{1,2})[\/.\-](\d{2}|\d{4})$/);
  if (m) {
    const year = expandYear(m[2]);
    return year == null ? "" : expiryMonthEndYmd(year, Number(m[1]));
  }

  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
  if (m) {
    const year = expandYear(m[3]);
    return year == null ? "" : expiryMonthEndYmd(year, Number(m[2]));
  }

  m = s.match(/^(\d{2})(\d{4})$/);
  if (m) return expiryMonthEndYmd(Number(m[2]), Number(m[1]));

  return "";
}
