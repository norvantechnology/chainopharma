import { AppButton, InlineButtonProgress } from "../components/ui/buttons.jsx";
import { useEffect, useMemo, useState } from "react";
import AppShell from "../layouts/AppShell.jsx";
import CommonTable from "../components/CommonTable.jsx";
import CommonModal from "../components/CommonModal.jsx";
import ModalFooterShell from "../components/ui/ModalFooterShell.jsx";
import CommonSelectField from "../components/CommonSelectField.jsx";
import { OrderDetailFacts, OrderDetailFulfillment } from "../components/orders/OrderDetailSummary.jsx";
import { readAuth } from "../services/authStorage.js";
import { isRetailerAuth } from "../utils/businessRole.js";
import { parseApiError } from "../utils/api.js";
import { emitToast } from "../services/toastBus.js";
import { can } from "../utils/access.js";
import {
  acceptOrder,
  cancelOrderRetailer,
  confirmDelivery,
  createPurchaseFromOrder,
  dispatchOrder,
  getOrderById,
  getWholesalerOrderView,
  listIncomingOrders,
  listMyOrders,
  rejectOrder
} from "../services/orderService.js";
import OrdersQuickActions from "../components/orders/OrdersQuickActions.jsx";
import { IconPurchaseOrder } from "../components/ui/AppIcons.jsx";
import "../components/MasterModalForm.css";
import "./OrdersPage.css";

const ACCEPTED_STATUSES = new Set(["ACCEPTED", "DISPATCHED", "DELIVERED"]);

function round2(v) {
  return Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;
}

function calcLineTotal(qty, unitPrice, discountPercent, gstPercent) {
  const q = Math.max(0, Number(qty || 0));
  const rate = Math.max(0, Number(unitPrice || 0));
  const disc = Math.max(0, Number(discountPercent || 0));
  const gst = Math.max(0, Number(gstPercent || 0));
  const gross = round2(rate * q);
  const discAmt = round2(gross * (disc / 100));
  const taxable = round2(gross - discAmt);
  const gstAmt = round2(taxable * (gst / 100));
  return round2(taxable + gstAmt);
}

function fmtMoney(v) {
  return `₹${Number(v || 0).toFixed(2)}`;
}

function fmtQty(v) {
  const n = Number(v || 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
}

export default function OrdersPage() {
  const auth = readAuth();
  const isRetailer = useMemo(() => isRetailerAuth(auth), [auth]);
  const canView = can("ORDERS", "VIEW") || can("PURCHASE_ORDERS", "VIEW");
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [acceptNotes, setAcceptNotes] = useState("");
  const [overrides, setOverrides] = useState({});
  const [openPurchaseModal, setOpenPurchaseModal] = useState(false);
  const [purchaseItems, setPurchaseItems] = useState([]);
  const [actionBusyKey, setActionBusyKey] = useState(null);
  const [acceptBusy, setAcceptBusy] = useState(false);
  const [purchaseBusy, setPurchaseBusy] = useState(false);

  async function refresh() {
    if (!canView) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const r = isRetailer ? await listMyOrders({ status: status || undefined }) : await listIncomingOrders({ status: status || undefined });
    if (r.status >= 200 && r.status < 300 && r.json?.ok) setRows(r.json?.data?.items || []);
    else if (r.status !== 401) emitToast({ type: "error", message: parseApiError(r) });
    setLoading(false);
  }
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRetailer, status, canView]);

  const liveAcceptSummary = useMemo(() => {
    const items = detail?.items || [];
    let acceptedItems = 0;
    let acceptedQty = 0;
    let acceptedAmt = 0;
    for (const it of items) {
      const q = Math.max(0, Number(overrides[it.id]?.accepted_qty ?? it.ordered_qty ?? 0) || 0);
      if (q > 0) acceptedItems += 1;
      acceptedQty = round2(acceptedQty + q);
      acceptedAmt = round2(acceptedAmt + calcLineTotal(q, it.unit_price, it.discount_percent, it.gst_percent));
    }
    return { acceptedItems, acceptedQty, acceptedAmt };
  }, [detail, overrides]);

  const livePurchaseSummary = useMemo(() => {
    const items = detail?.items || [];
    let recvItems = 0;
    let recvQty = 0;
    let recvAmt = 0;
    for (const it of items) {
      const entry = purchaseItems.find((x) => x.order_item_id === it.id);
      const q = Math.max(0, Number(entry?.received_qty ?? 0) || 0);
      if (q > 0) recvItems += 1;
      recvQty = round2(recvQty + q);
      recvAmt = round2(recvAmt + calcLineTotal(q, it.unit_price, it.discount_percent, it.gst_percent));
    }
    return { recvItems, recvQty, recvAmt };
  }, [detail, purchaseItems]);

  if (!canView) {
    return (
      <AppShell userName={auth?.user?.full_name || "User"} userEmail={auth?.user?.email || auth?.email || ""} userBusinessName={auth?.user?.firm_name || ""} userGstNumber={auth?.user?.gst_number || ""} variant="user">
        <div className="pageWrap">
          <div className="pageCard">
            <div className="raTitle">Orders</div>
            <div className="raSub">You don’t have permission to view marketplace orders.</div>
          </div>
        </div>
      </AppShell>
    );
  }

  async function openView(row) {
    setOpenPurchaseModal(false);
    setSelected(row);
    setDetail(null);
    setDetailLoading(true);
    try {
      const r = isRetailer ? await getOrderById(row.id) : await getWholesalerOrderView(row.id);
      if (r.status >= 200 && r.status < 300 && r.json?.ok) {
        const data = r.json?.data || null;
        setDetail(data);
        if (!isRetailer && data?.order?.status === "PENDING") {
          const next = {};
          for (const it of data.items || []) {
            next[it.id] = {
              accepted_qty: Number(it.ordered_qty || 0),
              free_qty: Number(it.free_qty || 0),
              batch_id: it.batch_id || ""
            };
          }
          setOverrides(next);
        } else {
          setOverrides({});
        }
      } else {
        emitToast({ type: "error", message: parseApiError(r) });
        setSelected(null);
        setDetail(null);
      }
    } finally {
      setDetailLoading(false);
    }
  }

  async function quickAction(type, row) {
    let r = null;
    const busyKey = `${type}:${row?.id || ""}`;
    setActionBusyKey(busyKey);
    try {
      if (type === "cancel") r = await cancelOrderRetailer(row.id, {});
      if (type === "dispatch") r = await dispatchOrder(row.id);
      if (type === "reject") r = await rejectOrder(row.id, { rejection_reason: rejectReason || "Rejected by wholesaler" });
      if (type === "confirm") r = await confirmDelivery(row.id);
      if (type === "purchase") {
        setSelected(row);
        setDetail(null);
        setOpenPurchaseModal(true);
        setDetailLoading(true);
        try {
          const dr = await getOrderById(row.id);
          if (dr.status >= 200 && dr.status < 300 && dr.json?.ok) {
            const lines = dr.json?.data?.items || [];
            setDetail(dr.json?.data || null);
            setPurchaseItems(
              lines.map((x) => ({
                order_item_id: x.id,
                received_qty: x.accepted_qty != null ? Number(x.accepted_qty) : Number(x.ordered_qty || 0)
              }))
            );
          } else {
            emitToast({ type: "error", message: parseApiError(dr) });
            setOpenPurchaseModal(false);
            setSelected(null);
            setDetail(null);
          }
        } finally {
          setDetailLoading(false);
        }
        return;
      }

      if (r && r.status >= 200 && r.status < 300 && r.json?.ok) {
        setSelected(null);
        setDetail(null);
        setRejectReason("");
        refresh();
        emitToast({ type: "success", message: "Updated." });
        return;
      }
      if (r) emitToast({ type: "error", message: parseApiError(r) });
    } finally {
      setActionBusyKey(null);
    }
  }

  function setOverride(itemId, key, value) {
    setOverrides((p) => ({ ...p, [itemId]: { ...(p[itemId] || {}), [key]: value } }));
  }

  async function onAcceptSubmit() {
    if (!selected?.id || !detail?.items?.length) return;
    if (acceptBusy) return;
    if (!(liveAcceptSummary.acceptedQty > 0)) {
      emitToast({ type: "error", message: "At least one item must have accepted quantity greater than 0." });
      return;
    }
    setAcceptBusy(true);
    const item_overrides = detail.items.map((it) => ({
      order_item_id: it.id,
      accepted_qty: Math.max(0, Number(overrides[it.id]?.accepted_qty ?? it.ordered_qty ?? 0) || 0),
      free_qty: Math.max(0, Number(overrides[it.id]?.free_qty ?? it.free_qty ?? 0) || 0),
      batch_id: overrides[it.id]?.batch_id || undefined
    }));
    try {
      const r = await acceptOrder(selected.id, { wholesaler_notes: acceptNotes || null, item_overrides });
      if (r.status >= 200 && r.status < 300 && r.json?.ok) {
        emitToast({ type: "success", message: "Order accepted." });
        setAcceptNotes("");
        setOverrides({});
        setSelected(null);
        refresh();
        return;
      }
      emitToast({ type: "error", message: parseApiError(r) });
    } finally {
      setAcceptBusy(false);
    }
  }

  async function onCreatePurchaseWithAdjust() {
    if (!selected?.id) return;
    if (purchaseBusy) return;
    if (!(livePurchaseSummary.recvQty > 0)) {
      emitToast({ type: "error", message: "Enter received quantity > 0 for at least one item." });
      return;
    }
    setPurchaseBusy(true);
    try {
      const r = await createPurchaseFromOrder(selected.id, { items: purchaseItems });
      if (r.status >= 200 && r.status < 300 && r.json?.ok) {
        setOpenPurchaseModal(false);
        setPurchaseItems([]);
        setSelected(null);
        setDetail(null);
        refresh();
        emitToast({ type: "success", message: "Purchase invoice created." });
        return;
      }
      emitToast({ type: "error", message: parseApiError(r) });
    } finally {
      setPurchaseBusy(false);
    }
  }

  const detailStatus = String(detail?.order?.status || "").toUpperCase();
  const detailIsAccepted = ACCEPTED_STATUSES.has(detailStatus);

  const columns = [
    { key: "order_number", label: "Order No", mobilePrimary: true },
    { key: isRetailer ? "wholesaler_firm_name" : "retailer_firm_name", label: isRetailer ? "Wholesaler" : "Retailer" },
    {
      key: "ordered_amount",
      label: "Ordered",
      align: "right",
      render: (_, r) => {
        const amt = r.ordered_amount ?? r.total_amount ?? 0;
        const qty = r.ordered_qty_total;
        return (
          <div className="ordMoneyCell">
            <div className="ordMoneyMain">{fmtMoney(amt)}</div>
            {qty != null ? <div className="ordMoneySub">Qty {fmtQty(qty)}</div> : null}
          </div>
        );
      }
    },
    {
      key: "accepted_amount",
      label: "Accepted",
      align: "right",
      render: (_, r) => {
        const st = String(r.status || "").toUpperCase();
        if (!ACCEPTED_STATUSES.has(st) || r.accepted_amount == null) {
          return <span className="ordMutedDash">—</span>;
        }
        const orderedAmt = Number(r.ordered_amount ?? r.total_amount ?? 0);
        const acceptedAmt = Number(r.accepted_amount || 0);
        const diff = Math.abs(acceptedAmt - orderedAmt) > 0.01;
        return (
          <div className="ordMoneyCell">
            <div className={`ordMoneyMain ${diff ? "ordMoneyMain--changed" : ""}`}>{fmtMoney(acceptedAmt)}</div>
            {r.accepted_qty_total != null ? <div className="ordMoneySub">Qty {fmtQty(r.accepted_qty_total)}</div> : null}
          </div>
        );
      }
    },
    { key: "status", label: "Status" },
    {
      key: "actions",
      label: "Actions",
      render: (_, r) => (
        <OrdersQuickActions
          isRetailer={isRetailer}
          row={r}
          onView={openView}
          onQuickAction={quickAction}
          rejectReason={rejectReason}
          busyKey={actionBusyKey}
        />
      )
    }
  ];

  return (
    <AppShell userName={auth?.user?.full_name || "User"} userEmail={auth?.user?.email || auth?.email || ""} userBusinessName={auth?.user?.firm_name || ""} userGstNumber={auth?.user?.gst_number || ""} variant="user">
      <div className="pageWrap ordersPage">
        <div className="raTop">
          <div>
            <div className="raTitle">{isRetailer ? "My Orders" : "Orders"}</div>
          </div>
        </div>
        <div className="pageCard">
          <CommonTable
            title=""
            subtitle=""
            compact
            loading={loading}
            countText={loading ? "Loading..." : `${rows.length} orders`}
            filters={[
              {
                id: "status",
                label: "Status",
                value: status,
                onChange: setStatus,
                options: [{ value: "", label: "All status" }, ...["PENDING", "ACCEPTED", "REJECTED", "DISPATCHED", "DELIVERED", "CANCELLED"].map((s) => ({ value: s, label: s }))]
              }
            ]}
            rows={rows}
            getRowId={(r) => r.id}
            columns={columns.map((c) => ({
              id: c.key,
              header: c.label,
              align: c.align,
              mobilePrimary: c.mobilePrimary,
              mobilePriority: c.mobilePriority,
              render: (r) => (typeof c.render === "function" ? c.render(r[c.key], r) : r[c.key] ?? "-")
            }))}
          />
        </div>
      </div>

      <CommonModal
        open={Boolean(selected) && !openPurchaseModal}
        ariaLabel="orders-detail"
        onClose={() => {
          setSelected(null);
          setDetail(null);
          setDetailLoading(false);
        }}
        title={selected?.order_number || "Order details"}
        subtitle=""
        size="lg"
        icon={<IconPurchaseOrder />}
        loading={detailLoading}
        loadingText="Loading order…"
      >
        <div className="mfzGrid ordDetailGrid">
          <div className={`mfz12 ordDetailTopBand ${isRetailer ? "ordDetailTopBand--split" : ""}`}>
            <OrderDetailFacts detail={detail} isRetailer={isRetailer} />
            {isRetailer ? <OrderDetailFulfillment order={detail?.order} /> : null}
          </div>

          <div className="mfz12 ordSection">
            <CommonTable
              title=""
              subtitle=""
              compact
              columnPrefsKey="orders-detail-lines-v2"
              loading={false}
              countText={detail?.items?.length ? `${detail.items.length} items` : "0 items"}
              rows={detail?.items || []}
              getRowId={(r) => r.id}
              columns={[
                { id: "product_name", header: "Product", mobilePrimary: true, render: (r) => r.product_name || "—" },
                { id: "packing", header: "Packing", mobilePriority: 3, render: (r) => r.packing || "—" },
                {
                  id: "batch_no",
                  header: "Batch",
                  sortable: false,
                  mobilePriority: 3,
                  render: (r) => r.batch_no || r.batchNo || (r.batch_id ? String(r.batch_id).slice(0, 8) : "—")
                },
                {
                  id: "unit_price",
                  header: "Rate",
                  align: "right",
                  sortable: false,
                  mobilePriority: 2,
                  render: (r) => {
                    const rate = r.unit_price ?? r.rate;
                    return rate == null ? "—" : fmtMoney(rate);
                  }
                },
                { id: "ordered_qty", header: "Ord. Qty", align: "right", render: (r) => fmtQty(r.ordered_qty) },
                {
                  id: "ordered_amount",
                  header: "Ord. Amt",
                  align: "right",
                  render: (r) => fmtMoney(r.ordered_amount ?? r.line_total ?? 0)
                },
                {
                  id: "accepted_qty",
                  header: "Acc. Qty",
                  align: "right",
                  render: (r) => {
                    if (!detailIsAccepted) return <span className="ordMutedDash">—</span>;
                    const oq = Number(r.ordered_qty || 0);
                    const aq = Number(r.accepted_qty ?? 0);
                    return <span className={aq !== oq ? "ordDiffVal" : ""}>{fmtQty(aq)}</span>;
                  }
                },
                {
                  id: "accepted_amount",
                  header: "Acc. Amt",
                  align: "right",
                  render: (r) => {
                    if (!detailIsAccepted) return <span className="ordMutedDash">—</span>;
                    const oa = Number(r.ordered_amount ?? r.line_total ?? 0);
                    const aa = Number(r.accepted_amount ?? 0);
                    return <span className={Math.abs(aa - oa) > 0.01 ? "ordDiffVal" : ""}>{fmtMoney(aa)}</span>;
                  }
                },
                { id: "free_qty", header: "Free", align: "right", sortable: false, mobilePriority: 3, render: (r) => fmtQty(r.free_qty) },
                ...(isRetailer
                  ? []
                  : [{ id: "available_stock", header: "Available", align: "right", mobilePriority: 3, render: (r) => fmtQty(r.available_stock) }])
              ]}
            />
          </div>

          {!isRetailer && detailStatus === "PENDING" ? (
            <div className="mfz12 ordAcceptBox">
              <div className="ordAcceptHead">
                <h4>Accept Order</h4>
                <div className="ordAcceptLiveBadge">
                  Accepting {liveAcceptSummary.acceptedItems} {liveAcceptSummary.acceptedItems === 1 ? "item" : "items"} · Qty{" "}
                  {fmtQty(liveAcceptSummary.acceptedQty)} · <strong>{fmtMoney(liveAcceptSummary.acceptedAmt)}</strong>
                </div>
              </div>
              {(detail?.items || []).map((it) => {
                const batches = Array.isArray(it.available_batches) ? it.available_batches : [];
                const selectedBatch = overrides[it.id]?.batch_id ?? it.batch_id ?? "";
                const curAcceptQty = overrides[it.id]?.accepted_qty ?? it.ordered_qty;
                const lineAccAmt = calcLineTotal(curAcceptQty, it.unit_price, it.discount_percent, it.gst_percent);
                return (
                  <div key={it.id} className="ordOverrideRow">
                    <div className="ordOverrideProduct">
                      <div style={{ fontWeight: 800 }}>{it.product_name}</div>
                      <div style={{ fontSize: 12, color: "var(--color-text-3)" }}>
                        Ordered {fmtQty(it.ordered_qty)} ({fmtMoney(it.ordered_amount ?? it.line_total)})
                        {it.batch_no ? ` · Req. batch ${it.batch_no}` : ""}
                      </div>
                    </div>
                    <label className="ordFieldWrap">
                      <span className="ordFieldLabel">Accepted qty</span>
                      <input
                        className="mfzInput"
                        type="number"
                        min="0"
                        placeholder="Accepted qty"
                        value={curAcceptQty}
                        onChange={(e) => setOverride(it.id, "accepted_qty", e.target.value)}
                      />
                      <span className="ordFieldHint">Amt: {fmtMoney(lineAccAmt)}</span>
                    </label>
                    <label className="ordFieldWrap">
                      <span className="ordFieldLabel">Free qty</span>
                      <input
                        className="mfzInput"
                        type="number"
                        min="0"
                        placeholder="Free qty"
                        value={overrides[it.id]?.free_qty ?? it.free_qty ?? 0}
                        onChange={(e) => setOverride(it.id, "free_qty", e.target.value)}
                      />
                    </label>
                    <label className="ordFieldWrap">
                      <span className="ordFieldLabel">Batch</span>
                      <CommonSelectField
                        value={selectedBatch || ""}
                        placeholder="Auto (FEFO)"
                        options={[
                          ...batches.map((b) => ({
                            value: b.batch_id || b.id,
                            label:
                              (b.batch_no || String(b.batch_id || "").slice(0, 8)) +
                              ` · Exp ${String(b.expiry_date || "").slice(0, 10)} · Stock ${Number(b.current_stock || 0)}`
                          })),
                          ...(selectedBatch && !batches.some((b) => String(b.batch_id || b.id) === String(selectedBatch))
                            ? [{ value: selectedBatch, label: `Requested ${it.batch_no || String(selectedBatch).slice(0, 8)}` }]
                            : [])
                        ]}
                        onChange={(v) => setOverride(it.id, "batch_id", v)}
                      />
                    </label>
                  </div>
                );
              })}
              <textarea className="mfzTextarea" placeholder="Wholesaler notes" value={acceptNotes} onChange={(e) => setAcceptNotes(e.target.value)} />
              <div className="ordActions">
                <input className="mfzInput" placeholder="Rejection reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                <AppButton
                  variant="danger"
                  onClick={() => quickAction("reject", selected)}
                  disabled={actionBusyKey === `reject:${selected?.id || ""}`}
                >
                  {actionBusyKey === `reject:${selected?.id || ""}` ? <InlineButtonProgress label="Rejecting…" /> : "Reject"}
                </AppButton>
                <AppButton onClick={onAcceptSubmit} disabled={acceptBusy || !(liveAcceptSummary.acceptedQty > 0)}>
                  {acceptBusy ? <InlineButtonProgress label="Accepting…" /> : "Accept Order with Adjustments"}
                </AppButton>
              </div>
            </div>
          ) : null}
        </div>
      </CommonModal>

      <CommonModal
        open={openPurchaseModal}
        ariaLabel="orders-create-purchase"
        size="lg"
        icon={<IconPurchaseOrder />}
        loading={detailLoading}
        loadingText="Loading order items…"
        onClose={() => {
          setOpenPurchaseModal(false);
          setSelected(null);
          setDetail(null);
          setPurchaseItems([]);
        }}
        title="Add to Purchases"
        subtitle={detail?.order?.order_number ? `${detail.order.order_number} · ${detail.order.wholesaler_firm_name || ""}` : ""}
        footer={
          <ModalFooterShell variant="appActions">
            <AppButton
              variant="secondary"
              type="button"
              onClick={() => {
                setOpenPurchaseModal(false);
                setSelected(null);
                setDetail(null);
                setPurchaseItems([]);
              }}
              disabled={purchaseBusy}
            >
              Cancel
            </AppButton>
            <AppButton
              variant="primary"
              type="button"
              onClick={onCreatePurchaseWithAdjust}
              disabled={purchaseBusy || detailLoading || !(livePurchaseSummary.recvQty > 0)}
            >
              {purchaseBusy ? <InlineButtonProgress label="Creating…" /> : "Create Purchase Invoice"}
            </AppButton>
          </ModalFooterShell>
        }
      >
        <div className="ordPurchaseModal">
          <div className="ordPurchaseSummary">
            <div className="ordPurchaseStat">
              <span className="ordPurchaseStatLabel">Ordered</span>
              <span className="ordPurchaseStatVal">
                Qty {fmtQty(detail?.order?.ordered_qty_total)} · {fmtMoney(detail?.order?.ordered_amount ?? detail?.order?.total_amount)}
              </span>
            </div>
            <div className="ordPurchaseStat">
              <span className="ordPurchaseStatLabel">Accepted</span>
              <span className="ordPurchaseStatVal">
                Qty {fmtQty(detail?.order?.accepted_qty_total)} · {fmtMoney(detail?.order?.accepted_amount ?? detail?.order?.total_amount)}
              </span>
            </div>
            <div className="ordPurchaseStat ordPurchaseStat--highlight">
              <span className="ordPurchaseStatLabel">Receiving into Purchase</span>
              <span className="ordPurchaseStatVal">
                {livePurchaseSummary.recvItems} {livePurchaseSummary.recvItems === 1 ? "item" : "items"} · Qty{" "}
                {fmtQty(livePurchaseSummary.recvQty)} · {fmtMoney(livePurchaseSummary.recvAmt)}
              </span>
            </div>
          </div>

          <div className="ordPurchaseList">
            <div className="ordPurchaseHead" aria-hidden="true">
              <span>Product &amp; Batch</span>
              <span className="ordNum">Ordered</span>
              <span className="ordNum">Accepted</span>
              <span>Received Qty</span>
              <span className="ordNum">Est. Total</span>
            </div>
            {(detail?.items || []).map((it) => {
              const row = purchaseItems.find((x) => x.order_item_id === it.id) || { received_qty: 0 };
              const accQty = it.accepted_qty != null ? Number(it.accepted_qty) : Number(it.ordered_qty || 0);
              const lineEst = calcLineTotal(row.received_qty, it.unit_price, it.discount_percent, it.gst_percent);
              return (
                <div key={it.id} className="ordPurchaseItem">
                  <div className="ordPurchaseItemMain">
                    <div className="ordPurchaseItemName">{it.product_name || "—"}</div>
                    <div className="ordPurchaseItemSub">
                      {[
                        it.batch_no ? `Batch ${it.batch_no}` : "",
                        it.packing ? it.packing : "",
                        it.unit_price != null ? `Rate ${fmtMoney(it.unit_price)}` : ""
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div className="ordPurchaseCell ordNum">
                    <span className="ordPurchaseMobileLabel">Ordered</span>
                    <span>{fmtQty(it.ordered_qty)}</span>
                  </div>
                  <div className="ordPurchaseCell ordNum">
                    <span className="ordPurchaseMobileLabel">Accepted</span>
                    <span>{fmtQty(accQty)}</span>
                  </div>
                  <div className="ordPurchaseQtyCell">
                    <label className="ordPurchaseMobileLabel" htmlFor={`recv-qty-${it.id}`}>
                      Received Qty
                    </label>
                    <input
                      id={`recv-qty-${it.id}`}
                      type="number"
                      min="0"
                      className="mfzInput ordPurchaseQtyInput"
                      value={row.received_qty}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value || 0));
                        setPurchaseItems((prev) =>
                          prev.map((p) => (p.order_item_id === it.id ? { ...p, received_qty: val } : p))
                        );
                      }}
                    />
                  </div>
                  <div className="ordPurchaseCell ordNum ordPurchaseEst">
                    <span className="ordPurchaseMobileLabel">Est. Total</span>
                    <span>{fmtMoney(lineEst)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CommonModal>
    </AppShell>
  );
}
