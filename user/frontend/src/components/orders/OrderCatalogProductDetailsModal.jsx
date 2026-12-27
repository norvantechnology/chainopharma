import { AppButton } from "../ui/buttons.jsx";
import { useEffect, useMemo, useState } from "react";
import CommonModal from "../CommonModal.jsx";
import ModalFooterShell from "../ui/ModalFooterShell.jsx";
import QtyStepper from "../ui/QtyStepper.jsx";
import { IconPill, IconStore } from "../ui/AppIcons.jsx";
import { listProductBatches } from "../../services/productBatchService.js";
import { emitToast } from "../../services/toastBus.js";
import { parseApiError } from "../../utils/api.js";
import "./OrderCatalogProductDetailsModal.css";

const PAGE_SIZE = 50;

function n(v) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function fmtDate(v) {
  const s = String(v || "").slice(0, 10);
  return s || "—";
}

function normalizeBatch(b) {
  const stock = n(b.current_stock ?? b.stock_billable_qty ?? b.total_stock);
  return {
    ...b,
    batch_id: b.batch_id || b.id,
    unit_price: n(b.unit_price ?? b.sales_rate),
    sales_rate: n(b.sales_rate ?? b.unit_price),
    current_stock: stock
  };
}

export default function OrderCatalogProductDetailsModal({
  open,
  onClose,
  row,
  wholesalerName: wholesalerNameProp,
  initialQtyByBatchId,
  onAddBatchesToCart
}) {
  const wholesalerName = wholesalerNameProp || row?.wholesaler_name || "";
  const productId = String(row?.product_id || row?.id || "");
  const initialQtyKey = JSON.stringify(initialQtyByBatchId || {});
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [batches, setBatches] = useState([]);
  const [qtyByBatch, setQtyByBatch] = useState({});
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);

  useEffect(() => {
    if (!open || !productId) {
      setBatches([]);
      setQtyByBatch({});
      setPage(1);
      setHasNext(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setBusy(true);
      setPage(1);
      const r = await listProductBatches({
        product_id: productId,
        productId,
        sellable: 1,
        page: 1,
        limit: PAGE_SIZE
      });
      if (cancelled) return;
      if (r.status >= 200 && r.status < 300 && r.json?.ok) {
        const items = (r.json?.data?.items || []).map(normalizeBatch).filter((b) => b.batch_id && b.current_stock > 0);
        setBatches(items);
        const next = {};
        for (const b of items) {
          const id = String(b.batch_id || "");
          const existing = Number(initialQtyByBatchId?.[id] || 0);
          if (existing > 0) next[id] = existing;
        }
        setQtyByBatch(next);
        setHasNext(Boolean(r.json?.meta?.pagination?.has_next));
      } else {
        setBatches([]);
        setQtyByBatch({});
        setHasNext(false);
        if (r.status !== 401) emitToast({ type: "error", message: parseApiError(r) });
      }
      setBusy(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, productId, initialQtyKey]);

  async function loadMore() {
    if (!productId || loadingMore || !hasNext) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    const r = await listProductBatches({
      product_id: productId,
      productId,
      sellable: 1,
      page: nextPage,
      limit: PAGE_SIZE
    });
    if (r.status >= 200 && r.status < 300 && r.json?.ok) {
      const items = (r.json?.data?.items || []).map(normalizeBatch).filter((b) => b.batch_id && b.current_stock > 0);
      setBatches((prev) => {
        const seen = new Set(prev.map((b) => String(b.batch_id)));
        const merged = [...prev];
        for (const b of items) {
          if (!seen.has(String(b.batch_id))) merged.push(b);
        }
        return merged;
      });
      setPage(nextPage);
      setHasNext(Boolean(r.json?.meta?.pagination?.has_next));
    } else if (r.status !== 401) {
      emitToast({ type: "error", message: parseApiError(r) });
    }
    setLoadingMore(false);
  }

  const selectedCount = useMemo(
    () => Object.values(qtyByBatch).filter((q) => Number(q) > 0).length,
    [qtyByBatch]
  );

  function setQty(batchId, qty) {
    const id = String(batchId || "");
    const max = Math.max(0, Math.floor(n(batches.find((b) => String(b.batch_id) === id)?.current_stock)));
    const nextQty = Math.max(0, Math.min(max || Number.MAX_SAFE_INTEGER, Math.floor(Number(qty) || 0)));
    setQtyByBatch((prev) => {
      const copy = { ...prev };
      if (nextQty <= 0) delete copy[id];
      else copy[id] = nextQty;
      return copy;
    });
  }

  function handleAdd() {
    const lines = [];
    for (const b of batches) {
      const id = String(b.batch_id || "");
      const qty = Number(qtyByBatch[id] || 0);
      if (!(qty > 0)) continue;
      lines.push({
        batch: b,
        qty,
        unit_price: n(b.unit_price ?? b.sales_rate)
      });
    }
    if (!lines.length) {
      emitToast({ type: "error", message: "Select quantity for at least one batch." });
      return;
    }
    onAddBatchesToCart?.(row, lines);
    onClose?.();
  }

  return (
    <CommonModal
      open={open}
      ariaLabel="order-product-details"
      onClose={onClose}
      size="lg"
      title="Select batch & quantity"
      footer={
        <ModalFooterShell variant="appActions">
          <AppButton variant="secondary" type="button" onClick={onClose}>
            Close
          </AppButton>
          {typeof onAddBatchesToCart === "function" ? (
            <AppButton variant="primary" type="button" onClick={handleAdd} disabled={busy || !selectedCount}>
              Add to cart{selectedCount ? ` (${selectedCount})` : ""}
            </AppButton>
          ) : null}
        </ModalFooterShell>
      }
    >
      <div className="cpd_wrap">
        <div className="cpd_section">
          <div className="cpd_sectionHeader">
            <div className="cpd_sectionIcon cpd_iconBlue">
              <IconStore />
            </div>
            <span className="cpd_sectionTitle">Wholesaler</span>
          </div>
          <div className="cpd_grid">
            <div className="cpd_field cpd_span12">
              <div className="cpd_label">Wholesaler Name</div>
              <div className="cpd_value cpd_valueLarge">{wholesalerName || "—"}</div>
            </div>
          </div>
        </div>

        <div className="cpd_section">
          <div className="cpd_sectionHeader">
            <div className="cpd_sectionIcon cpd_iconGreen">
              <IconPill />
            </div>
            <span className="cpd_sectionTitle">Product</span>
          </div>
          <div className="cpd_grid">
            <div className="cpd_field cpd_span12">
              <div className="cpd_label">Product Name</div>
              <div className="cpd_value cpd_valueLarge">{row?.product_name || "—"}</div>
            </div>
            <div className="cpd_field cpd_span4">
              <div className="cpd_label">Code</div>
              <div className="cpd_value cpd_mono">{row?.product_code || "—"}</div>
            </div>
            <div className="cpd_field cpd_span4">
              <div className="cpd_label">Drug</div>
              <div className="cpd_value">{row?.drug_name || "—"}</div>
            </div>
            <div className="cpd_field cpd_span4">
              <div className="cpd_label">Packing</div>
              <div className="cpd_value">{row?.packing || "—"}</div>
            </div>
          </div>
        </div>

        <div className="cpd_section">
          <div className="cpd_sectionHeader">
            <span className="cpd_sectionTitle">Available batches</span>
          </div>
          {busy ? (
            <div className="cpd_value">Loading batches…</div>
          ) : !batches.length ? (
            <div className="cpd_value">No sellable batches with stock.</div>
          ) : (
            <>
              <div className="cpd_batchTableWrap">
                <table className="cpd_batchTable">
                  <thead>
                    <tr>
                      <th>Batch</th>
                      <th>Expiry</th>
                      <th>Rate</th>
                      <th>Stock</th>
                      <th>Order qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((b) => {
                      const id = String(b.batch_id || "");
                      const stock = Math.floor(n(b.current_stock));
                      const qty = Number(qtyByBatch[id] || 0);
                      return (
                        <tr key={id}>
                          <td>
                            <div className="cpd_batchNo">{b.batch_no || id.slice(0, 8)}</div>
                            {b.mrp != null ? <div className="cpd_batchMeta">MRP ₹{n(b.mrp).toFixed(2)}</div> : null}
                          </td>
                          <td>{fmtDate(b.expiry_date)}</td>
                          <td>₹{n(b.unit_price ?? b.sales_rate).toFixed(2)}</td>
                          <td>{stock}</td>
                          <td>
                            <QtyStepper
                              size="sm"
                              value={qty}
                              min={0}
                              max={stock > 0 ? stock : null}
                              onChange={(next) => setQty(id, next)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {hasNext ? (
                <div style={{ marginTop: 12 }}>
                  <AppButton variant="secondary" type="button" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? "Loading…" : "Load more batches"}
                  </AppButton>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </CommonModal>
  );
}
