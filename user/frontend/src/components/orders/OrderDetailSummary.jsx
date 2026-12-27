/**
 * Order detail modal — facts column (Ordered vs Accepted) + retailer fulfillment block.
 */
const ACCEPTED_STATUSES = new Set(["ACCEPTED", "DISPATCHED", "DELIVERED"]);

function fmtMoney(v) {
  return `₹${Number(v || 0).toFixed(2)}`;
}

function fmtQty(v) {
  const n = Number(v || 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
}

export function OrderDetailFacts({ detail, isRetailer }) {
  const order = detail?.order || {};
  const items = Array.isArray(detail?.items) ? detail.items : [];
  const partyLabel = isRetailer ? "Wholesaler" : "Retailer";
  const partyName = isRetailer ? order.wholesaler_firm_name : order.retailer_firm_name;
  const status = String(order.status || "").toUpperCase();
  const isAccepted = ACCEPTED_STATUSES.has(status);

  const orderedItemsCount =
    order.ordered_items_count != null
      ? Number(order.ordered_items_count)
      : items.filter((it) => Number(it.ordered_qty || 0) > 0).length;
  const orderedQtyTotal =
    order.ordered_qty_total != null
      ? Number(order.ordered_qty_total)
      : items.reduce((s, it) => s + Number(it.ordered_qty || 0), 0);
  const orderedAmount =
    order.ordered_amount != null ? Number(order.ordered_amount) : Number(order.total_amount || 0);

  const acceptedItemsCount = isAccepted
    ? order.accepted_items_count != null
      ? Number(order.accepted_items_count)
      : items.filter((it) => Number(it.accepted_qty || 0) > 0).length
    : null;
  const acceptedQtyTotal = isAccepted
    ? order.accepted_qty_total != null
      ? Number(order.accepted_qty_total)
      : items.reduce((s, it) => s + Number(it.accepted_qty || 0), 0)
    : null;
  const acceptedAmount = isAccepted
    ? order.accepted_amount != null
      ? Number(order.accepted_amount)
      : items.reduce((s, it) => s + Number(it.accepted_amount ?? 0), 0)
    : null;

  const adjusted =
    isAccepted &&
    (Math.abs(Number(acceptedQtyTotal || 0) - orderedQtyTotal) > 0.0001 ||
      Math.abs(Number(acceptedAmount || 0) - orderedAmount) > 0.01);

  return (
    <section className="ordFactsCard" aria-label="Order facts">
      <div className="ordFactsStack">
        <div className="ordFactRow">
          <span className="ordFactLabel">Placed</span>
          <span className="ordFactValue ordFactValueMono">
            {order.placed_at ? new Date(order.placed_at).toLocaleString() : "—"}
          </span>
        </div>
        <div className="ordFactRow">
          <span className="ordFactLabel">{partyLabel}</span>
          <span className="ordFactValue">{partyName || "—"}</span>
        </div>
        <div className="ordFactRow">
          <span className="ordFactLabel">Status</span>
          <span className="ordFactValue">
            {status || "—"}
            {adjusted ? <span className="ordAdjustedPill">Adjusted</span> : null}
          </span>
        </div>

        <div className="ordSummarySplit">
          <div className="ordSummaryTile">
            <div className="ordSummaryTileTitle">Ordered</div>
            <div className="ordSummaryTileMeta">
              {orderedItemsCount} {orderedItemsCount === 1 ? "item" : "items"} · Qty {fmtQty(orderedQtyTotal)}
            </div>
            <div className="ordSummaryTileAmt">{fmtMoney(orderedAmount)}</div>
          </div>

          <div className={`ordSummaryTile ${isAccepted ? "ordSummaryTile--accepted" : "ordSummaryTile--pending"}`}>
            <div className="ordSummaryTileTitle">Accepted</div>
            {isAccepted ? (
              <>
                <div className="ordSummaryTileMeta">
                  {acceptedItemsCount} {acceptedItemsCount === 1 ? "item" : "items"} · Qty {fmtQty(acceptedQtyTotal)}
                </div>
                <div className="ordSummaryTileAmt ordSummaryTileAmt--primary">{fmtMoney(acceptedAmount)}</div>
              </>
            ) : (
              <>
                <div className="ordSummaryTileMeta">Not accepted yet</div>
                <div className="ordSummaryTileAmt ordSummaryTileAmt--muted">—</div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const FULFILLMENT_STEPS = [
  { key: "accepted", title: "Accepted", getAt: (o) => o?.accepted_at },
  { key: "dispatched", title: "Dispatched", getAt: (o) => o?.dispatched_at },
  { key: "delivered", title: "Delivered", getAt: (o) => o?.delivered_at }
];

export function OrderDetailFulfillment({ order }) {
  return (
    <section className="ordFulfillmentCompact" aria-label="Fulfillment">
      <div className="ordFulfillmentHead">Fulfillment</div>
      <ul className="ordFulfillmentList">
        {FULFILLMENT_STEPS.map(({ key, title, getAt }) => {
          const at = getAt(order);
          return (
            <li key={key} className={at ? "ordFulfillmentItem--done" : "ordFulfillmentItem--pending"}>
              <span className="ordFulfillmentStep">{title}</span>
              <span className="ordFulfillmentStat">{at ? new Date(at).toLocaleString() : "Pending"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
