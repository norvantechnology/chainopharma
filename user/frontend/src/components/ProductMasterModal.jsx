import { InlineButtonProgress } from "./ui/buttons.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import CommonModal from "./CommonModal.jsx";
import "./MasterModalForm.css";
import MasterSelectWithCreate from "./MasterSelectWithCreate.jsx";
import CommonSelectField from "./CommonSelectField.jsx";
import { checkProductName } from "../services/productService.js";
import { toDivisionOption } from "../utils/divisionLabel.js";
import { isRetailerAuth } from "../utils/businessRole.js";
import { readAuth } from "../services/authStorage.js";
import { IconProductMark } from "./ui/AppIcons.jsx";
import ModalFooterShell from "./ui/ModalFooterShell.jsx";

function clean(v) {
  return String(v ?? "").trim();
}

function toBool(v) {
  if (v === true || v === false) return v;
  const s = String(v ?? "").trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(s)) return true;
  return false;
}

const GST_OPTIONS = ["0", "5", "12", "18", "28"];

export default function ProductMasterModal({
  open,
  mode = "add",
  busy = false,
  initialValue = null,
  mfgCompanyOptions = [],
  divisionOptions = [],
  onRefreshMfg,
  onRefreshDivisions,
  onClose,
  onSubmit,
  portal = false,
  portalZIndex = 480
}) {
  const readOnly = mode === "view";
  const isRetailer = useMemo(() => isRetailerAuth(readAuth()), []);
  const [form, setForm] = useState(() => emptyForm());
  const [touched, setTouched] = useState({});

  function emptyForm() {
    return {
      code: "",
      name: "",
      drugName: "",
      divisionId: "",
      mfgCompanyId: "",
      hsnCode: "",
      rackLocation: "",
      packing: "",
      bulkPack: "",
      casePack: "",
      conversionUnit: "",
      salesGST: "",
      purchaseGST: "",
      salesScheme: "",
      schemeQtyPaid: "",
      schemeQtyFree: "",
      stockable: true,
      isDiscountEnabled: true,
      isControl: false,
      isHalfScheme: false,
      isOtc: true,
      lowStockAlertEnabled: false,
      lowStockThreshold: "0"
    };
  }

  useEffect(() => {
    if (!open) return;
    if (initialValue) {
      setForm({
        code: clean(initialValue.code),
        name: clean(initialValue.name),
        drugName: clean(initialValue.drug_name ?? initialValue.drugName),
        divisionId: clean(initialValue.division_id ?? initialValue.divisionId),
        mfgCompanyId: clean(initialValue.mfg_company_id ?? initialValue.mfgCompanyId),
        hsnCode: clean(initialValue.hsn_code ?? initialValue.hsnCode),
        rackLocation: clean(initialValue.rack_location ?? initialValue.rackLocation),
        packing: clean(initialValue.packing),
        bulkPack: clean(initialValue.bulk_pack ?? initialValue.bulkPack),
        casePack: clean(initialValue.case_pack ?? initialValue.casePack),
        conversionUnit: clean(initialValue.conversion_unit ?? initialValue.conversionUnit),
        salesGST:
          initialValue.sales_gst !== undefined && initialValue.sales_gst !== null
            ? String(initialValue.sales_gst)
            : initialValue.salesGST != null
              ? String(initialValue.salesGST)
              : "",
        purchaseGST:
          initialValue.purchase_gst !== undefined && initialValue.purchase_gst !== null
            ? String(initialValue.purchase_gst)
            : initialValue.purchaseGST != null
              ? String(initialValue.purchaseGST)
              : "",
        salesScheme: clean(initialValue.sales_scheme ?? initialValue.salesScheme),
        schemeQtyPaid:
          initialValue.scheme_qty_paid != null ? String(initialValue.scheme_qty_paid) : initialValue.schemeQtyPaid != null ? String(initialValue.schemeQtyPaid) : "",
        schemeQtyFree:
          initialValue.scheme_qty_free != null ? String(initialValue.scheme_qty_free) : initialValue.schemeQtyFree != null ? String(initialValue.schemeQtyFree) : "",
        stockable: initialValue.stockable !== undefined ? toBool(initialValue.stockable) : true,
        isDiscountEnabled:
          initialValue.is_discount_enabled !== undefined
            ? toBool(initialValue.is_discount_enabled)
            : initialValue.isDiscountEnabled !== undefined
              ? toBool(initialValue.isDiscountEnabled)
              : true,
        isControl: toBool(initialValue.is_control ?? initialValue.isControl),
        isHalfScheme: toBool(initialValue.is_half_scheme ?? initialValue.isHalfScheme),
        isOtc:
          initialValue.is_otc !== undefined
            ? toBool(initialValue.is_otc)
            : initialValue.isOtc !== undefined
              ? toBool(initialValue.isOtc)
              : true,
        lowStockAlertEnabled: toBool(initialValue.low_stock_alert_enabled ?? initialValue.lowStockAlertEnabled),
        lowStockThreshold: String(initialValue.low_stock_threshold ?? initialValue.lowStockThreshold ?? 0)
      });
    } else {
      setForm(emptyForm());
    }
    setTouched({});
  }, [open, initialValue]);

  const selectedDivision = useMemo(() => {
    const id = String(form.divisionId || "").trim();
    if (!id) return null;
    return (divisionOptions || []).find((d) => String(d.id) === id) || null;
  }, [form.divisionId, divisionOptions]);

  const derivedMfgCompanyId = String(form.mfgCompanyId || "") || (selectedDivision ? String(selectedDivision.mfg_company_id || "") : "");

  const divisionChoices = useMemo(() => {
    const mfg = String(form.mfgCompanyId || "").trim();
    const rows = mfg
      ? (divisionOptions || []).filter((d) => String(d.mfg_company_id || "") === mfg)
      : divisionOptions || [];
    return rows.map((d) => ({ ...toDivisionOption(d), value: String(d.id) }));
  }, [divisionOptions, form.mfgCompanyId]);

  const mfgChoices = useMemo(
    () =>
      (mfgCompanyOptions || []).map((m) => ({
        value: String(m.id),
        label: `${m.name || ""}${m.short_name ? ` (${m.short_name})` : ""}`
      })),
    [mfgCompanyOptions]
  );

  const selectedMfg = useMemo(() => {
    const id = derivedMfgCompanyId;
    if (!id) return null;
    return (mfgCompanyOptions || []).find((c) => String(c.id) === id) || null;
  }, [derivedMfgCompanyId, mfgCompanyOptions]);

  useEffect(() => {
    if (!open || readOnly) return;
    if (selectedDivision) {
      const mfg = String(selectedDivision.mfg_company_id || "");
      if (mfg && String(form.mfgCompanyId || "") !== mfg) {
        setForm((p) => ({ ...p, mfgCompanyId: mfg }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDivision?.id]);

  const [nameCheck, setNameCheck] = useState({ loading: false, available: true, existing: null });
  const checkTimer = useRef(null);
  useEffect(() => {
    if (!open || readOnly) return;
    const name = clean(form.name);
    const mfg = derivedMfgCompanyId;
    if (!name || name.length < 2 || (!isRetailer && !mfg)) {
      setNameCheck({ loading: false, available: true, existing: null });
      return;
    }
    if (checkTimer.current) clearTimeout(checkTimer.current);
    setNameCheck((p) => ({ ...p, loading: true }));
    checkTimer.current = setTimeout(async () => {
      try {
        const res = await checkProductName({
          name,
          mfgCompanyId: mfg || "",
          excludeId: initialValue?.id || ""
        });
        const data = res?.json?.data || {};
        setNameCheck({
          loading: false,
          available: Boolean(data.available ?? true),
          existing: data.existing_product || null
        });
      } catch {
        setNameCheck({ loading: false, available: true, existing: null });
      }
    }, 300);
    return () => {
      if (checkTimer.current) clearTimeout(checkTimer.current);
    };
  }, [open, readOnly, form.name, derivedMfgCompanyId, initialValue?.id, isRetailer]);

  const thresholdNum = Number(form.lowStockThreshold);
  const thresholdInvalid = form.lowStockAlertEnabled && (!Number.isFinite(thresholdNum) || thresholdNum < 0);

  const errors = useMemo(() => {
    const out = {};
    if (clean(form.name).length < 2) out.name = "Enter a product name (at least 2 characters).";
    if (!isRetailer && !clean(form.divisionId)) out.divisionId = "Choose a division.";
    if (nameCheck.existing) {
      out.name = isRetailer
        ? `“${form.name}” is already in your catalog (${nameCheck.existing.code}).`
        : `“${form.name}” already exists for this manufacturer (${nameCheck.existing.code}).`;
    }
    if (form.salesGST && !GST_OPTIONS.includes(String(form.salesGST))) out.salesGST = "Choose a valid GST slab.";
    if (form.purchaseGST && !GST_OPTIONS.includes(String(form.purchaseGST))) out.purchaseGST = "Choose a valid GST slab.";
    const hsn = clean(form.hsnCode).replace(/\s+/g, "");
    if (hsn && !/^\d{4}(\d{2}){0,2}$/.test(hsn)) out.hsnCode = "HSN code must be 4, 6, or 8 digits.";
    if (!isRetailer) {
      const freeN = Number(form.schemeQtyFree);
      const paidN = Number(form.schemeQtyPaid);
      if (clean(form.schemeQtyFree) && clean(form.schemeQtyPaid)) {
        if (!Number.isFinite(paidN) || paidN <= 0) out.schemeQtyPaid = "Paid quantity must be greater than 0 when free quantity is set.";
      }
      if (Number.isFinite(freeN) && freeN > 0 && (!clean(form.schemeQtyPaid) || !(paidN > 0))) {
        out.schemeQtyPaid = "Paid quantity must be greater than 0 when free quantity is set.";
      }
    }
    if (thresholdInvalid) out.lowStockThreshold = "Enter zero or a positive number.";
    return out;
  }, [form, nameCheck.existing, thresholdInvalid, isRetailer]);

  const hasErrors = Object.keys(errors).length > 0;
  const canSubmit = !busy && !readOnly && !hasErrors;

  const title = mode === "add" ? "Add product" : mode === "edit" ? "Edit product" : "Product";

  function setField(k, v) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  function setPurchaseGST(v) {
    setForm((p) => ({ ...p, purchaseGST: v, salesGST: v }));
  }

  function buildPayload() {
    const payload = {
      ...(mode === "add" ? { code: clean(form.code) || undefined } : {}),
      name: clean(form.name),
      drugName: clean(form.drugName) || undefined,
      divisionId: clean(form.divisionId) || undefined,
      mfgCompanyId: clean(form.mfgCompanyId) || undefined,
      hsnCode: clean(form.hsnCode).replace(/\s+/g, "") || undefined,
      rackLocation: clean(form.rackLocation) || undefined,
      packing: clean(form.packing) || undefined,
      bulkPack: clean(form.bulkPack) || undefined,
      casePack: clean(form.casePack) || undefined,
      conversionUnit: clean(form.conversionUnit) || undefined,
      salesGST: clean(form.salesGST) !== "" ? Number(form.salesGST) : null,
      purchaseGST: clean(form.purchaseGST) !== "" ? Number(form.purchaseGST) : null,
      salesScheme: isRetailer ? undefined : clean(form.salesScheme) || undefined,
      schemeQtyPaid: isRetailer
        ? null
        : clean(form.schemeQtyPaid) !== ""
          ? Number(form.schemeQtyPaid)
          : null,
      schemeQtyFree: isRetailer
        ? null
        : clean(form.schemeQtyFree) !== ""
          ? Number(form.schemeQtyFree)
          : null,
      stockable: Boolean(form.stockable),
      isDiscountEnabled: Boolean(form.isDiscountEnabled),
      isControl: Boolean(form.isControl),
      isHalfScheme: isRetailer ? false : Boolean(form.isHalfScheme),
      isOtc: Boolean(form.isOtc),
      lowStockAlertEnabled: Boolean(form.lowStockAlertEnabled),
      lowStockThreshold: form.lowStockAlertEnabled ? Number(form.lowStockThreshold || 0) : 0
    };
    return payload;
  }

  const nameHintClass =
    (isRetailer || derivedMfgCompanyId) && clean(form.name).length >= 2
      ? nameCheck.loading
        ? "mfzHelp"
        : nameCheck.existing
          ? "mfzErr"
          : "mfzHelp"
      : "mfzHelp";

  return (
    <CommonModal
      open={open}
      title={title}
      icon={<IconProductMark />}
      onClose={() => !busy && onClose?.()}
      size="lg"
      portal={portal}
      portalZIndex={portalZIndex}
      footer={
        <ModalFooterShell meta={readOnly || !hasErrors ? "" : "Fix errors to save."}>
          <button className="mfzBtn appBtn appBtn_secondary appBtn_md" type="button" data-cm-cancel="true" disabled={busy} onClick={() => onClose?.()}>
            {readOnly ? "Close" : "Cancel"}
          </button>
          {!readOnly ? (
            <button className="mfzBtn appBtn appBtn_primary appBtn_md" type="button" data-cm-primary="true" disabled={!canSubmit} onClick={() => onSubmit?.(buildPayload())}>
              {busy ? (
                <InlineButtonProgress label="Saving…" />
              ) : mode === "add" ? (
                "Create product"
              ) : (
                "Save changes"
              )}
            </button>
          ) : null}
        </ModalFooterShell>
      }
    >
      <div className="mfz">
        <div className="mfzBody">
          <section className="mfzPanel" aria-label="Identity">
            <div className="mfzPanelHead">
              <div>
                <div className="mfzHeadKicker">Identity</div>
              </div>
            </div>
            <div className="mfzPanelBody">
              <div className="mfzGrid">
                {!isRetailer ? (
                  <>
                    <div className="mfzField mfz12">
                      <div className="mfzLabel">
                        Division <span className="reqMark" aria-hidden="true">*</span>
                      </div>
                      <MasterSelectWithCreate
                        kind="division"
                        productMfgOptions={mfgCompanyOptions}
                        selectClassName="mfzInput"
                        value={String(form.divisionId || "")}
                        disabled={busy || readOnly}
                        onChange={(v, createdRow) => {
                          const id = v != null ? String(v) : "";
                          const row =
                            (createdRow && String(createdRow.id) === id ? createdRow : null) ||
                            (divisionOptions || []).find((d) => String(d.id) === id);
                          const mfg = row?.mfg_company_id != null ? String(row.mfg_company_id) : "";
                          setForm((p) => ({ ...p, divisionId: id, mfgCompanyId: mfg || "" }));
                        }}
                        onListsRefresh={async () => {
                          if (onRefreshDivisions) await onRefreshDivisions();
                          if (onRefreshMfg) await onRefreshMfg();
                        }}
                        placeholder="Select division"
                        options={divisionChoices}
                      />
                      {errors.divisionId && (touched.divisionId || clean(form.name).length > 0) ? <div className="mfzErr">{errors.divisionId}</div> : null}
                    </div>

                    <div className="mfzField mfz12">
                      <div className="mfzLabel">Manufacturer</div>
                      <MasterSelectWithCreate
                        kind="mfgCompany"
                        selectClassName="mfzInput"
                        value={String(form.mfgCompanyId || "")}
                        disabled={busy || readOnly}
                        onChange={(v, createdRow) => {
                          const id = v != null ? String(v) : "";
                          if (createdRow && String(createdRow.id) === id && onRefreshMfg) {
                            onRefreshMfg();
                          }
                          setForm((p) => {
                            const current = (divisionOptions || []).find((d) => String(d.id) === String(p.divisionId || ""));
                            const keepDivision = Boolean(id && current && String(current.mfg_company_id || "") === id);
                            return {
                              ...p,
                              mfgCompanyId: id,
                              divisionId: keepDivision ? p.divisionId : ""
                            };
                          });
                        }}
                        onListsRefresh={async () => {
                          if (onRefreshMfg) await onRefreshMfg();
                        }}
                        placeholder="Select manufacturer"
                        options={mfgChoices}
                        buttonTitle="Create manufacturer"
                      />
                      {selectedMfg
                        ? (() => {
                            const parts = [
                              selectedMfg.sale_lock ? "Sale locked" : "",
                              selectedMfg.prevent_free_qty ? "No free qty" : "",
                              selectedMfg.prevent_discount ? "No discounts" : "",
                              selectedMfg.prevent_net_rate ? "Net rate locked" : ""
                            ].filter(Boolean);
                            return parts.length ? <div className="mfzHelp">{parts.join(" · ")}</div> : null;
                          })()
                        : (
                          <div className="mfzHelp">Add a manufacturer, then choose or create its division.</div>
                        )}
                    </div>
                  </>
                ) : (
                  <div className="mfzField mfz12">
                    <div className="mfzLabel">Manufacturer</div>
                    <MasterSelectWithCreate
                      kind="mfgCompany"
                      selectClassName="mfzInput"
                      value={String(form.mfgCompanyId || "")}
                      disabled={busy || readOnly}
                      onChange={(v, createdRow) => {
                        const id = v != null ? String(v) : "";
                        if (createdRow && String(createdRow.id) === id && onRefreshMfg) {
                          onRefreshMfg();
                        }
                        setForm((p) => ({ ...p, mfgCompanyId: id }));
                      }}
                      onListsRefresh={async () => {
                        if (onRefreshMfg) await onRefreshMfg();
                      }}
                      placeholder="Optional  brand or company"
                      options={mfgChoices}
                      buttonTitle="Create manufacturer"
                    />
                  </div>
                )}

                <div className="mfzField mfz4">
                  <div className="mfzLabel">SKU code</div>
                  <input
                    className="mfzInput"
                    value={form.code}
                    readOnly={readOnly || mode === "edit"}
                    placeholder={mode === "add" ? "Leave blank to auto-generate" : ""}
                    onChange={(e) => setField("code", e.target.value)}
                  />
                </div>

                <div className="mfzField mfz8">
                  <div className="mfzLabel">
                    Product name <span className="reqMark" aria-hidden="true">*</span>
                  </div>
                  <input
                    className="mfzInput"
                    value={form.name}
                    readOnly={readOnly}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    onChange={(e) => setField("name", e.target.value)}
                  />
                  {(isRetailer || derivedMfgCompanyId) && clean(form.name).length >= 2 && (nameCheck.loading || nameCheck.existing) ? (
                    <div className={nameHintClass}>
                      {nameCheck.loading
                        ? "Checking…"
                        : `Already used by ${nameCheck.existing.code}`}
                    </div>
                  ) : null}
                  {errors.name && (touched.name || clean(form.name).length > 0) ? <div className="mfzErr">{errors.name}</div> : null}
                </div>

                <div className="mfzField mfz12">
                  <div className="mfzLabel">Generic / drug name</div>
                  <input className="mfzInput" value={form.drugName} readOnly={readOnly} onChange={(e) => setField("drugName", e.target.value)} />
                </div>

                <div className={isRetailer ? "mfzField mfz6" : "mfzField mfz12"}>
                  <div className="mfzLabel">HSN code</div>
                  <input
                    className="mfzInput"
                    value={form.hsnCode}
                    readOnly={readOnly}
                    inputMode="numeric"
                    onChange={(e) => setField("hsnCode", e.target.value)}
                    placeholder="e.g. 3004"
                  />
                  {errors.hsnCode ? <div className="mfzErr">{errors.hsnCode}</div> : null}
                </div>
                {isRetailer ? (
                  <div className="mfzField mfz6">
                    <div className="mfzLabel">Rack or shelf</div>
                    <input
                      className="mfzInput"
                      value={form.rackLocation}
                      readOnly={readOnly}
                      onChange={(e) => setField("rackLocation", e.target.value)}
                      placeholder="e.g. A-3, cold chain"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section className="mfzPanel" aria-label="Packaging">
            <div className="mfzPanelHead">
              <div>
                <div className="mfzHeadKicker">Packaging</div>
              </div>
            </div>
            <div className="mfzPanelBody">
              <div className="mfzGrid">
                <div className="mfzField mfz4">
                  <div className="mfzLabel">Pack</div>
                  <input className="mfzInput" value={form.packing} readOnly={readOnly} onChange={(e) => setField("packing", e.target.value)} placeholder="e.g. 10×10" />
                </div>
                <div className="mfzField mfz4">
                  <div className="mfzLabel">Bulk pack</div>
                  <input className="mfzInput" value={form.bulkPack} readOnly={readOnly} onChange={(e) => setField("bulkPack", e.target.value)} placeholder="e.g. 10 boxes" />
                </div>
                <div className="mfzField mfz4">
                  <div className="mfzLabel">Case pack</div>
                  <input className="mfzInput" value={form.casePack} readOnly={readOnly} onChange={(e) => setField("casePack", e.target.value)} placeholder="e.g. 100 strips" />
                </div>
                <div className="mfzField mfz12">
                  <div className="mfzLabel">Conversion</div>
                  <input
                    className="mfzInput"
                    value={form.conversionUnit}
                    readOnly={readOnly}
                    onChange={(e) => setField("conversionUnit", e.target.value)}
                    placeholder="e.g. 1 box = 10 strips"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="mfzPanel" aria-label="Tax">
            <div className="mfzPanelHead">
              <div>
                <div className="mfzHeadKicker">GST</div>
              </div>
            </div>
            <div className="mfzPanelBody">
              <div className="mfzGrid">
                <div className="mfzField mfz6">
                  <div className="mfzLabel">Purchase GST %</div>
                  <CommonSelectField
                    value={form.purchaseGST}
                    disabled={readOnly}
                    placeholder="Select"
                    options={GST_OPTIONS.map((g) => ({ value: String(g), label: `${g}%` }))}
                    onChange={(v) => setPurchaseGST(v)}
                  />
                  {errors.purchaseGST ? <div className="mfzErr">{errors.purchaseGST}</div> : null}
                </div>
                <div className="mfzField mfz6">
                  <div className="mfzLabel">Sales GST %</div>
                  <CommonSelectField
                    value={form.salesGST}
                    disabled={readOnly}
                    placeholder="Select"
                    options={GST_OPTIONS.map((g) => ({ value: String(g), label: `${g}%` }))}
                    onChange={(v) => setField("salesGST", v)}
                  />
                  {errors.salesGST ? <div className="mfzErr">{errors.salesGST}</div> : null}
                </div>
              </div>
            </div>
          </section>

          {!isRetailer ? (
            <section className="mfzPanel" aria-label="Scheme">
              <div className="mfzPanelHead">
                <div>
                  <div className="mfzHeadKicker">Scheme</div>
                </div>
              </div>
              <div className="mfzPanelBody">
                <div className="mfzGrid">
                  <div className="mfzField mfz12">
                    <div className="mfzLabel">Scheme note</div>
                    <input className="mfzInput" value={form.salesScheme} readOnly={readOnly} onChange={(e) => setField("salesScheme", e.target.value)} placeholder="e.g. 10+1" />
                  </div>
                  <div className="mfzField mfz6">
                    <div className="mfzLabel">Paid qty</div>
                    <input className="mfzInput" type="number" min="0" value={form.schemeQtyPaid} readOnly={readOnly} onChange={(e) => setField("schemeQtyPaid", e.target.value)} />
                    {errors.schemeQtyPaid ? <div className="mfzErr">{errors.schemeQtyPaid}</div> : null}
                  </div>
                  <div className="mfzField mfz6">
                    <div className="mfzLabel">Free qty</div>
                    <input className="mfzInput" type="number" min="0" value={form.schemeQtyFree} readOnly={readOnly} onChange={(e) => setField("schemeQtyFree", e.target.value)} />
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          <section className="mfzPanel" aria-label="Flags">
            <div className="mfzPanelHead">
              <div>
                <div className="mfzHeadKicker">Policy</div>
              </div>
            </div>
            <div className="mfzPanelBody">
              <div className="mfzChecks">
                {(isRetailer
                  ? [
                      ["stockable", "Stockable", "Track inventory."],
                      ["isDiscountEnabled", "Allow discounts", "Line discounts at billing."],
                      ["isControl", "Controlled (Schedule H/H1/X)", "Prescription required in sales."],
                      ["isOtc", "OTC", "Sold without prescription when allowed."]
                    ]
                  : [
                      ["stockable", "Stockable", "Track inventory."],
                      ["isDiscountEnabled", "Allow discounts", "Retail and net discounts."],
                      ["isControl", "Controlled (Rx)", "Prescription required in sales."],
                      ["isHalfScheme", "Half scheme", "Free units at 50% taxable value."]
                    ]
                ).map(([k, label, tip]) => (
                  <label key={k} className="mfzCheck" title={tip}>
                    <input
                      type="checkbox"
                      checked={Boolean(form[k])}
                      disabled={
                        readOnly ||
                        (k === "isHalfScheme" && !form.isDiscountEnabled) ||
                        (k === "isOtc" && form.isControl)
                      }
                      onChange={(e) => {
                        const v = e.target.checked;
                        setForm((p) => {
                          const next = { ...p, [k]: v };
                          if (isRetailer && k === "isControl" && v) next.isOtc = false;
                          if (isRetailer && k === "isOtc" && v) next.isControl = false;
                          return next;
                        });
                      }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="mfzPanel" aria-label="Alerts">
            <div className="mfzPanelHead">
              <div>
                <div className="mfzHeadKicker">Low stock</div>
              </div>
            </div>
            <div className="mfzPanelBody">
              <div className="mfzGrid">
                <div className="mfzField mfz12">
                  <label className="mfzCheck">
                    <input type="checkbox" checked={Boolean(form.lowStockAlertEnabled)} disabled={readOnly} onChange={(e) => setField("lowStockAlertEnabled", e.target.checked)} />
                    <span>Low stock alert</span>
                  </label>
                </div>
                <div className="mfzField mfz6">
                  <div className="mfzLabel">Threshold</div>
                  <input
                    className="mfzInput"
                    type="number"
                    min="0"
                    step="0.001"
                    value={form.lowStockThreshold}
                    readOnly={readOnly || !form.lowStockAlertEnabled}
                    onChange={(e) => setField("lowStockThreshold", e.target.value)}
                  />
                  {errors.lowStockThreshold ? <div className="mfzErr">{errors.lowStockThreshold}</div> : null}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </CommonModal>
  );
}
