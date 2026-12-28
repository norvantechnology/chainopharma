/**
 * Central exports for list/table filtering: search field, styled native select,
 * calendar-backed date filter, and shared filter-sheet / toolbar slot markup.
 *
 * Import from `components/ui/tableFilters.jsx` instead of scattering filter UI.
 */
import CommonDatePicker from "../CommonDatePicker.jsx";
import CommonSelectField from "../CommonSelectField.jsx";
import { AppButton } from "./buttons.jsx";
import { IconTableCalendar, IconTableFunnel, IconX } from "./AppIcons.jsx";
import "./tableFilters.css";

export function TableSearch({
  value,
  onChange,
  placeholder = "Search records…",
  ariaLabel = "Search records",
  icon,
  onClear
}) {
  const v = value ?? "";
  return (
    <div className="tcSearch" role="search">
      {icon ? (
        <span className="tcSearchIcon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <input
        className="tcSearchInput"
        value={v}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {v ? (
        <AppButton
          className="tcClearBtn"
          variant="ghost"
          size="sm"
          iconOnly
          aria-label="Clear search"
          onClick={() => (onClear ? onClear() : onChange?.(""))}
          icon={<IconX />}
        />
      ) : null}
    </div>
  );
}

function optionsFromChildren(children) {
  const list = [];
  const walk = (nodes) => {
    for (const node of Array.isArray(nodes) ? nodes : [nodes]) {
      if (!node) continue;
      if (Array.isArray(node)) {
        walk(node);
        continue;
      }
      if (node?.props?.children && node.type !== "option") {
        walk(node.props.children);
        continue;
      }
      if (node?.props && ("value" in node.props || node.props.children != null)) {
        list.push({
          value: node.props.value ?? "",
          label: String(node.props.children ?? node.props.value ?? "")
        });
      }
    }
  };
  walk(children);
  return list;
}

export function TableSelect({ value, onChange, ariaLabel = "Filter", icon = null, children, options, className = "" }) {
  const resolved = options || optionsFromChildren(children);
  return (
    <div className={`tcSelectWrap tcSelectWrap_search ${className}`.trim()} role="presentation">
      {icon ? (
        <span className="tcSelectIconSlot" aria-hidden="true">
          {icon}
        </span>
      ) : (
        <span className="tcSelectIcon" aria-hidden="true" />
      )}
      <CommonSelectField
        className="tcSelectSearch"
        value={value ?? ""}
        onChange={(v) => onChange?.(v)}
        options={resolved}
        placeholder={resolved[0]?.label || "Select"}
        includePlaceholder={false}
        ariaLabel={ariaLabel}
      />
    </div>
  );
}

export function TableIconFunnel() {
  return <IconTableFunnel />;
}

export function TableIconCalendar() {
  return <IconTableCalendar />;
}

/** One row inside the mobile filter modal (and shared structure with toolbar). */
function TableFilterDateControl({ f }) {
  return (
    <div className="tcDateWrap">
      <span className="tcDateIcon" aria-hidden="true">
        <TableIconCalendar />
      </span>
      <CommonDatePicker
        value={f.value || ""}
        onChange={(v) => f.onChange?.(v)}
        ariaLabel={f.ariaLabel || f.label || "Date filter"}
        placeholder={f.placeholder || "dd/mm/yyyy"}
        size="sm"
        className="tblDateFilter"
      />
    </div>
  );
}

/** Mobile / sheet body: all filters in vertical layout. */
export function TableFilterSheetBody({ filterList = [] }) {
  return (
    <div className="tblFilterSheet">
      {filterList.map((f, idx) => {
        const rowKey = f.id || f.label || String(idx);
        if (f?.type === "date") {
          return (
            <div className="tblFilterRow" key={rowKey}>
              <div className="tblFilterLabel">{f.label || "Date"}</div>
              <div className="tblFilterCtrl">
                <TableFilterDateControl f={f} />
              </div>
            </div>
          );
        }
        return (
          <div className="tblFilterRow" key={rowKey}>
            <div className="tblFilterLabel">{f.label || "Filter"}</div>
            <div className="tblFilterCtrl">
              <TableSelect
                value={f.value}
                onChange={(v) => f.onChange?.(v)}
                ariaLabel={f.ariaLabel || f.label || "Filter"}
                options={(f.options || []).map((o) => ({ value: o.value, label: o.label }))}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Desktop toolbar slot for a single filter definition (date or select). */
export function TableToolbarFilterSlot({ filter: f }) {
  if (!f) return null;
  if (f.type === "date") {
    return (
      <div className="tblToolSlot tblToolSlot_date">
        <TableFilterDateControl f={f} />
      </div>
    );
  }
  return (
    <div className="tblToolSlot">
      <TableSelect
        value={f.value}
        onChange={(v) => f.onChange?.(v)}
        ariaLabel={f.ariaLabel || f.label || "Filter"}
        options={(f.options || []).map((o) => ({ value: o.value, label: o.label }))}
      />
    </div>
  );
}
