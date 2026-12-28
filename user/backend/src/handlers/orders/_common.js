const { query } = require("../../shared/db");

function clean(v) {
  return String(v ?? "").trim();
}

function n(v) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function round2(v) {
  return Math.round((Number(v) + Number.EPSILON) * 100) / 100;
}

/** Marketplace order discount comes from the product/batch only — never the wholesaler-retailer link. */
function marketplaceDiscountPercent(product, batch) {
  const productOff = product && product.is_discount_enabled === false;
  const batchOff = batch && batch.is_discount_enabled === false;
  if (productOff || batchOff) return 0;
  if (batch && batch.is_net) {
    const net = n(batch.net_discount_percent);
    if (net > 0) return Math.min(100, net);
  }
  const sales = n(batch?.discount_sales);
  if (sales > 0) return Math.min(100, sales);
  const retail = n(batch?.retail_discount_percent);
  if (retail > 0) return Math.min(100, retail);
  return 0;
}

async function getAccountContextForUser(userId) {
  const r = await query(
    `
    SELECT
      u.id,
      u.account_id,
      u.firm_name,
      u.full_name,
      u.phone_country_code,
      u.phone_number,
      u.email,
      u.address,
      u.city,
      u.state,
      u.pin_code,
      u.gst_number,
      u.drug_license_1_number,
      ur.code AS role_code
    FROM app_users u
    JOIN app_users au ON au.id = u.account_id
    JOIN roles ur ON ur.id = au.role_id
    WHERE u.id = $1
    LIMIT 1
    `,
    [userId]
  );
  return r.rows?.[0] || null;
}

async function getAccountProfile(accountId) {
  const r = await query(
    `
    SELECT
      u.id,
      u.firm_name,
      u.full_name,
      ur.code AS role_code
    FROM app_users u
    JOIN roles ur ON ur.id = u.role_id
    WHERE u.id = $1
    LIMIT 1
    `,
    [accountId]
  );
  return r.rows?.[0] || null;
}

function localFinancialYearString(d = new Date()) {
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const fyStart = month >= 4 ? year : year - 1;
  return `${fyStart}-${String((fyStart + 1) % 100).padStart(2, "0")}`;
}

async function nextOrderNumber(q, wholesalerAccountId) {
  const fy = localFinancialYearString();
  await q(
    `
    INSERT INTO invoice_counters (account_id, financial_year)
    VALUES ($1, $2)
    ON CONFLICT (account_id) DO NOTHING
    `,
    [wholesalerAccountId, fy]
  );
  const lock = await q(
    `
    SELECT financial_year, order_counter
    FROM invoice_counters
    WHERE account_id = $1
    FOR UPDATE
    `,
    [wholesalerAccountId]
  );
  const row = lock.rows?.[0] || { financial_year: fy, order_counter: 0 };
  const activeFy = String(row.financial_year || fy) === fy ? fy : fy;
  const next = Number(row.order_counter || 0) + 1;
  await q(
    `
    UPDATE invoice_counters
    SET financial_year = $2,
        order_counter = $3,
        updated_at = now()
    WHERE account_id = $1
    `,
    [wholesalerAccountId, activeFy, next]
  );
  return `ORD-${activeFy}-${String(next).padStart(4, "0")}`;
}

async function createInAppNotification(q, accountId, userId, type, title, body, payload = null) {
  await q(
    `
    INSERT INTO user_notifications (
      account_id, user_id, type, title, body, payload, created_by_user_id
    )
    VALUES ($1,$2,$3,$4,$5,$6::jsonb,$2)
    `,
    [accountId, userId, type, title, body, JSON.stringify(payload || {})]
  );
}

const TERMINAL_STATUSES = new Set(["REJECTED", "CANCELLED", "DELIVERED"]);
const ACCEPTED_ORDER_STATUSES = new Set(["ACCEPTED", "DISPATCHED", "DELIVERED"]);

function computeLineAmounts(qty, unitPrice, discountPercent, gstPercent) {
  const q = Math.max(0, n(qty));
  const rate = Math.max(0, n(unitPrice));
  const discPct = Math.max(0, n(discountPercent));
  const gstPct = Math.max(0, n(gstPercent));
  const gross = round2(rate * q);
  const discount_amount = round2(gross * (discPct / 100));
  const taxable_amount = round2(gross - discount_amount);
  const gst_amount = round2(taxable_amount * (gstPct / 100));
  const line_total = round2(taxable_amount + gst_amount);
  return { gross, discount_amount, taxable_amount, gst_amount, line_total };
}

function enrichOrderItemsAndSummary(order, rawItems = []) {
  const status = String(order?.status || "").toUpperCase();
  const isAccepted = ACCEPTED_ORDER_STATUSES.has(status);

  let orderedItemsCount = 0;
  let orderedQtyTotal = 0;
  let orderedSubtotal = 0;
  let orderedDiscount = 0;
  let orderedGst = 0;
  let orderedAmount = 0;

  let acceptedItemsCount = 0;
  let acceptedQtyTotal = 0;
  let acceptedSubtotal = 0;
  let acceptedDiscount = 0;
  let acceptedGst = 0;
  let acceptedAmount = 0;

  const items = (rawItems || []).map((it) => {
    const oQty = Math.max(0, n(it.ordered_qty));
    const oCalc = computeLineAmounts(oQty, it.unit_price, it.discount_percent, it.gst_percent);
    const oLineTotal = it.line_total != null ? round2(it.line_total) : oCalc.line_total;
    if (oQty > 0) orderedItemsCount += 1;
    orderedQtyTotal = round2(orderedQtyTotal + oQty);
    orderedSubtotal = round2(orderedSubtotal + oCalc.gross);
    orderedDiscount = round2(orderedDiscount + oCalc.discount_amount);
    orderedGst = round2(orderedGst + oCalc.gst_amount);
    orderedAmount = round2(orderedAmount + oLineTotal);

    let aQty = null;
    let aCalc = null;
    if (isAccepted) {
      aQty = Math.max(0, n(it.accepted_qty ?? 0));
      aCalc = computeLineAmounts(aQty, it.unit_price, it.discount_percent, it.gst_percent);
      if (aQty > 0) acceptedItemsCount += 1;
      acceptedQtyTotal = round2(acceptedQtyTotal + aQty);
      acceptedSubtotal = round2(acceptedSubtotal + aCalc.gross);
      acceptedDiscount = round2(acceptedDiscount + aCalc.discount_amount);
      acceptedGst = round2(acceptedGst + aCalc.gst_amount);
      acceptedAmount = round2(acceptedAmount + aCalc.line_total);
    }

    return {
      ...it,
      ordered_qty: oQty,
      ordered_amount: oLineTotal,
      ordered_line_total: oLineTotal,
      accepted_qty: isAccepted ? aQty : null,
      accepted_amount: isAccepted ? aCalc.line_total : null,
      accepted_line_total: isAccepted ? aCalc.line_total : null,
      accepted_subtotal: isAccepted ? aCalc.gross : null,
      accepted_discount_amount: isAccepted ? aCalc.discount_amount : null,
      accepted_taxable_amount: isAccepted ? aCalc.taxable_amount : null,
      accepted_gst_amount: isAccepted ? aCalc.gst_amount : null
    };
  });

  const enrichedOrder = {
    ...order,
    ordered_items_count: orderedItemsCount,
    ordered_qty_total: orderedQtyTotal,
    ordered_subtotal: orderedSubtotal,
    ordered_discount: orderedDiscount,
    ordered_gst: orderedGst,
    ordered_amount: items.length ? orderedAmount : round2(order?.total_amount || 0),
    accepted_items_count: isAccepted ? acceptedItemsCount : null,
    accepted_qty_total: isAccepted ? acceptedQtyTotal : null,
    accepted_subtotal: isAccepted ? acceptedSubtotal : null,
    accepted_discount: isAccepted ? acceptedDiscount : null,
    accepted_gst: isAccepted ? acceptedGst : null,
    accepted_amount: isAccepted ? acceptedAmount : null
  };

  return { order: enrichedOrder, items };
}

module.exports = {
  clean,
  n,
  round2,
  getAccountContextForUser,
  getAccountProfile,
  nextOrderNumber,
  createInAppNotification,
  TERMINAL_STATUSES,
  ACCEPTED_ORDER_STATUSES,
  computeLineAmounts,
  enrichOrderItemsAndSummary,
  marketplaceDiscountPercent
};

