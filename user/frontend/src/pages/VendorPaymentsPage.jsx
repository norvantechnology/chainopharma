import { InlineButtonProgress } from "../components/ui/buttons.jsx";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppShell from "../layouts/AppShell.jsx";
import CommonTable from "../components/CommonTable.jsx";
import CommonModal from "../components/CommonModal.jsx";
import CommonDatePicker from "../components/CommonDatePicker.jsx";
import CommonSelectField from "../components/CommonSelectField.jsx";
import { readAuth } from "../services/authStorage.js";
import { can } from "../utils/access.js";
import { isRetailerAuth } from "../utils/businessRole.js";
import { listDivisions } from "../services/divisionService.js";
import { listVendors } from "../services/vendorService.js";
import {
  listPurchaseInvoices,
  createDivisionPayment,
  createVendorPayment,
  listDivisionPayments,
  listVendorPayments
} from "../services/purchaseService.js";
import { parseApiError } from "../utils/api.js";
import { emitToast } from "../services/toastBus.js";
import { NAV_LABELS } from "../constants/navLabels.js";
import { IconAdvancePayment, IconWallet } from "../components/ui/AppIcons.jsx";
import { todayYmdLocal } from "../utils/date.js";

function canViewSupplierPayments() {
  return can("DIVISION_PAYMENTS", "VIEW") || can("VENDOR_PAYMENTS", "VIEW");
}

export default function VendorPaymentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const auth = readAuth();
  const user = auth?.user || null;
  const isRetailer = useMemo(() => isRetailerAuth(auth), [auth]);
  const canView = canViewSupplierPayments();
  const canAdd = can("DIVISION_PAYMENTS", "ADD") || can("VENDOR_PAYMENTS", "ADD");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [open, setOpen] = useState(false);
  const [paymentKind, setPaymentKind] = useState("INVOICE");
  const [form, setForm] = useState({
    partyId: "",
    purchaseInvoiceId: "",
    paymentDate: todayYmdLocal(),
    amount: "",
    paymentMode: "CASH",
    referenceNumber: "",
    notes: ""
  });

  // Dashboard quick action: `/division-payments?new=1` auto-opens create modal.
  useEffect(() => {
    if (!canAdd) return;
    if (String(searchParams.get("new") || "") !== "1") return;
    setPaymentKind("INVOICE");
    setForm((p) => ({ ...p, partyId: "", purchaseInvoiceId: "", paymentDate: todayYmdLocal(), amount: "", paymentMode: "CASH", referenceNumber: "", notes: "" }));
    setOpen(true);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("new");
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAdd, searchParams]);

  async function refresh() {
    setBusy(true);
    const params = {
      search,
      purchaseInvoiceId: invoiceFilter || undefined,
      paymentMode: modeFilter || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined
    };
    const vendorPayPromise = listVendorPayments({ ...params, vendorId: partyFilter || undefined });
    const divisionPayPromise = isRetailer
      ? Promise.resolve(null)
      : listDivisionPayments({ ...params, divisionId: undefined });
    const masterPromise = listVendors({ limit: 500, sortBy: "name", sortDir: "asc" });
    const divisionMasterPromise = isRetailer
      ? Promise.resolve(null)
      : listDivisions({ limit: 500, sortBy: "name", sortDir: "asc" });

    const [r, dPay, m, dMaster, i] = await Promise.all([
      vendorPayPromise,
      divisionPayPromise,
      masterPromise,
      divisionMasterPromise,
      listPurchaseInvoices({ limit: 500 })
    ]);
    const vendorRows = r.status >= 200 && r.status < 300 && r.json?.ok ? r.json?.data?.items || [] : [];
    const divisionRows = dPay && dPay.status >= 200 && dPay.status < 300 && dPay.json?.ok ? dPay.json?.data?.items || [] : [];
    if (r.status >= 200 && r.status < 300 && r.json?.ok) {
      const merged = [
        ...vendorRows.map((x) => ({ ...x, party_name: x.vendor_name || "", _kind: "PARTY" })),
        ...(!partyFilter
          ? divisionRows.map((x) => ({ ...x, party_name: x.division_name || "", vendor_name: x.division_name || "", _kind: "DIVISION" }))
          : [])
      ].sort((a, b) => String(b.payment_date || "").localeCompare(String(a.payment_date || "")));
      setRows(merged);
    } else if (r.status !== 401) emitToast({ type: "error", message: parseApiError(r) });
    if (m.status >= 200 && m.status < 300 && m.json?.ok) setVendors(m.json?.data?.vendors || []);
    if (dMaster && dMaster.status >= 200 && dMaster.status < 300 && dMaster.json?.ok) setDivisions(dMaster.json?.data?.divisions || []);
    if (i.status >= 200 && i.status < 300 && i.json?.ok) setInvoices(i.json?.data?.items || []);
    setBusy(false);
  }
  useEffect(() => {
    if (canView) refresh();
  }, [canView, isRetailer, search, partyFilter, invoiceFilter, modeFilter, dateFrom, dateTo]);

  const partyOptions = useMemo(() => {
    return [
      { value: "", label: "All parties" },
      ...(vendors || [])
        .filter((v) => Boolean(v.is_active) || String(v.id) === String(partyFilter || ""))
        .map((v) => ({
          value: String(v.id),
          label: `${v.name || ""}${v.code ? ` (${v.code})` : ""}`
        }))
    ];
  }, [vendors, partyFilter]);

  const pageTitle = NAV_LABELS.partyPayments;
  const invoiceOptions = useMemo(() => {
    return (invoices || []).filter((x) => String(x.status || "").toUpperCase() === "CONFIRMED" && Number(x.balance_due || 0) > 0);
  }, [invoices]);

  if (!canView) {
    return (
      <AppShell userName={user?.full_name || "User"} userEmail={user?.email || auth?.email || ""} userBusinessName={user?.firm_name || ""} userGstNumber={user?.gst_number || ""} variant="user">
        <div className="pageWrap">
          <div className="pageCard">
            <div className="raTitle">{pageTitle}</div>
            <div className="raSub">You do not have permission to view party payments.</div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell userName={user?.full_name || "User"} userEmail={user?.email || auth?.email || ""} userBusinessName={user?.firm_name || ""} userGstNumber={user?.gst_number || ""} variant="user">
      <div className="pageWrap">
        <div className="raTop">
          <div>
            <div className="raTitle">{pageTitle}</div>
          </div>
        </div>
        <div className="pageCard">
          <CommonTable
            title=""
            subtitle=""
            compact
            countText={busy ? "Loading..." : `${rows.length} payments`}
            search={search}
            onSearchChange={setSearch}
            filters={[
              {
                id: "party",
                label: "Party",
                value: partyFilter,
                onChange: setPartyFilter,
                options: partyOptions
              },
              {
                id: "invoice",
                label: "Invoice",
                value: invoiceFilter,
                onChange: setInvoiceFilter,
                options: [{ value: "", label: "All invoices" }, ...invoices.map((x) => ({ value: x.id, label: x.invoice_number }))]
              },
              {
                id: "mode",
                label: "Mode",
                value: modeFilter,
                onChange: setModeFilter,
                options: [
                  { value: "", label: "All modes" },
                  { value: "CASH", label: "Cash" },
                  { value: "CHEQUE", label: "Cheque" },
                  { value: "NEFT", label: "NEFT" },
                  { value: "UPI", label: "UPI" },
                  { value: "OTHER", label: "Other" }
                ]
              },
              { id: "from", label: "From", type: "date", value: dateFrom, onChange: setDateFrom },
              { id: "to", label: "To", type: "date", value: dateTo, onChange: setDateTo }
            ]}
            primaryAction={{
              label: "Record party payment",
              onClick: () => {
                setPaymentKind("INVOICE");
                setForm({
                  partyId: "",
                  purchaseInvoiceId: "",
                  paymentDate: new Date().toISOString().slice(0, 10),
                  amount: "",
                  paymentMode: "CASH",
                  referenceNumber: "",
                  notes: ""
                });
                setOpen(true);
              }
            }}
            rows={rows}
            getRowId={(r) => r.id}
            columns={[
              { id: "payment_date", header: "Date", render: (r) => String(r.payment_date || "").slice(0, 10) },
              {
                id: "party_name",
                header: "Party",
                render: (r) => r.party_name || r.vendor_name || r.division_name || ""
              },
              { id: "invoice_number", header: "Invoice", render: (r) => r.invoice_number || "" },
              { id: "amount", header: "Amount", align: "right", render: (r) => Number(r.amount || 0).toFixed(2) },
              { id: "payment_mode", header: "Mode", render: (r) => r.payment_mode || "" },
              { id: "reference_number", header: "Reference", render: (r) => r.reference_number || "" },
              { id: "notes", header: "Notes", sortable: false, render: (r) => <span style={{ color: "var(--color-text-3)" }}>{r.notes || ""}</span> },
              { id: "created_at", header: "Created", sortable: false, render: (r) => <span style={{ color: "var(--color-text-3)" }}>{String(r.created_at || "").slice(0, 10)}</span> }
            ]}
          />
        </div>
      </div>
      <CommonModal
        open={open}
        title={
          paymentKind === "ON_ACCOUNT" ? "Record Party Advance" : "Record Party Payment"
        }
        subtitle=""
        icon={paymentKind === "ON_ACCOUNT" ? <IconAdvancePayment /> : <IconWallet />}
        onClose={() => (busy ? null : setOpen(false))}
        footer={(
          <div className="sfmModalFooter">
            <button className="sfmBtnGhost" type="button" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
            <button
              className="sfmBtnPrimary"
              type="button"
              disabled={
                busy ||
                !form.paymentDate ||
                !(Number(form.amount) > 0) ||
                (paymentKind === "INVOICE"
                  ? !form.purchaseInvoiceId ||
                    (!form.partyId && !invoiceOptions.find((x) => String(x.id) === String(form.purchaseInvoiceId) && !x.vendor_id && x.division_id))
                  : !form.partyId)
              }
              onClick={async () => {
                setBusy(true);
                const payload = {
                  paymentDate: form.paymentDate,
                  amount: Number(form.amount),
                  paymentMode: form.paymentMode,
                  referenceNumber: form.referenceNumber,
                  notes: form.notes
                };
                if (paymentKind === "INVOICE") payload.purchaseInvoiceId = form.purchaseInvoiceId;
                let r;
                const selectedInvoice = invoiceOptions.find((x) => String(x.id) === String(form.purchaseInvoiceId));
                if (paymentKind === "INVOICE" && selectedInvoice && !selectedInvoice.vendor_id && selectedInvoice.division_id) {
                  r = await createDivisionPayment({
                    ...payload,
                    divisionId: selectedInvoice.division_id
                  });
                } else {
                  r = await createVendorPayment({
                    ...payload,
                    vendorId: form.partyId,
                    allocationType: paymentKind
                  });
                }
                if (r.status >= 200 && r.status < 300 && r.json?.ok) {
                  setOpen(false);
                  await refresh();
                } else if (r.status !== 401) emitToast({ type: "error", message: parseApiError(r) });
                setBusy(false);
              }}
            >
              {busy ? <InlineButtonProgress label="Working..." /> : "Save"}
            </button>
          </div>
        )}
      >
        <div className="sfm">
          <div className="sfmSection">
            <div className="sfmSectionHead">
              <div className="sfmTitle">Payment details</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className={`sfmBtnGhost${paymentKind === "INVOICE" ? " active" : ""}`} onClick={() => setPaymentKind("INVOICE")}>Invoice</button>
                <button type="button" className={`sfmBtnGhost${paymentKind === "ON_ACCOUNT" ? " active" : ""}`} onClick={() => { setPaymentKind("ON_ACCOUNT"); setForm((p) => ({ ...p, purchaseInvoiceId: "" })); }}>Advance</button>
              </div>
            </div>
            <div className="sfmGrid">
              <div className="raField">
                <label>Party <span className="reqMark" aria-hidden="true">*</span></label>
                <CommonSelectField
                  value={form.partyId}
                  placeholder="Select"
                  options={partyOptions.filter((o) => o.value).map((o) => ({ value: o.value, label: o.label }))}
                  onChange={(v) => setForm((p) => ({ ...p, partyId: v }))}
                />
              </div>
              {paymentKind === "INVOICE" ? (
                <div className="raField">
                  <label>Invoice <span className="reqMark" aria-hidden="true">*</span></label>
                  <CommonSelectField
                    value={form.purchaseInvoiceId}
                    placeholder="Select invoice"
                    options={invoiceOptions
                      .filter((x) => !form.partyId || String(x.vendor_id || "") === String(form.partyId) || (!x.vendor_id && x.division_id))
                      .map((x) => ({ value: x.id, label: `${x.invoice_number} (Bal ₹${Number(x.balance_due || 0).toFixed(2)})` }))}
                    onChange={(invoiceId) => {
                      const inv = invoiceOptions.find((x) => String(x.id) === String(invoiceId));
                      setForm((p) => ({ ...p, purchaseInvoiceId: invoiceId, amount: inv ? Number(inv.balance_due || 0).toFixed(2) : p.amount }));
                    }}
                  />
                </div>
              ) : null}
              <div className="raField"><label>Date <span className="reqMark" aria-hidden="true">*</span></label><CommonDatePicker value={form.paymentDate} onChange={(v) => setForm((p) => ({ ...p, paymentDate: v }))} ariaLabel="Payment date" /></div>
              <div className="raField"><label>Amount <span className="reqMark" aria-hidden="true">*</span></label><input className="raInput" type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} /></div>
              <div className="raField"><label>Mode</label><CommonSelectField value={form.paymentMode} includePlaceholder={false} options={["CASH", "UPI", "CARD", "CHEQUE", "NEFT", "OTHER"].map((v) => ({ value: v, label: v }))} onChange={(v) => setForm((p) => ({ ...p, paymentMode: v }))} /></div>
              <div className="raField"><label>Reference</label><input className="raInput" value={form.referenceNumber} onChange={(e) => setForm((p) => ({ ...p, referenceNumber: e.target.value }))} /></div>
            </div>
          </div>
        </div>
      </CommonModal>
    </AppShell>
  );
}
