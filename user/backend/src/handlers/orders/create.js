const { created, fail } = require("../../shared/response");
const { parseJsonBody } = require("../../shared/request");
const { requirePermission } = require("../../shared/auth");
const { getPermissionsForUser } = require("../../shared/permissions");
const { withTransaction, query } = require("../../shared/db");
const { clean, n, round2, getAccountContextForUser, getAccountProfile, nextOrderNumber, createInAppNotification, marketplaceDiscountPercent } = require("./_common");

async function handler(event) {
  const auth = await requirePermission(event, "ORDERS", "ADD");
  if (!auth.ok) return auth.resp;
  const actorId = String(auth.claims?.sub || "");
  const perms = await getPermissionsForUser(actorId);
  if (!perms.accountId) return fail(400, "BAD_REQUEST", "account not found");
  const actor = await getAccountContextForUser(actorId);
  if (String(actor?.role_code || "").toUpperCase() !== "RETAILER") {
    return fail(403, "FORBIDDEN", "Only retailers can place orders.");
  }

  const body = parseJsonBody(event);
  const wholesalerAccountId = clean(body.wholesaler_account_id || body.wholesalerAccountId);
  const items = Array.isArray(body.items) ? body.items : [];
  const retailerNotes = clean(body.retailer_notes || body.retailerNotes) || null;

  if (!wholesalerAccountId) return fail(400, "VALIDATION_ERROR", "wholesaler_account_id is required.");
  if (String(wholesalerAccountId) === String(perms.accountId)) return fail(400, "VALIDATION_ERROR", "Wholesaler cannot be same as retailer.");
  if (!items.length) return fail(400, "VALIDATION_ERROR", "At least one item is required.");

  const wholesaler = await getAccountProfile(wholesalerAccountId);
  if (!wholesaler || String(wholesaler.role_code || "").toUpperCase() !== "WHOLESALER") {
    return fail(400, "VALIDATION_ERROR", "Invalid wholesaler account.");
  }

  const link = await query(
    `
    SELECT *
    FROM wholesaler_retailer_links
    WHERE wholesaler_account_id = $1
      AND retailer_account_id = $2
      AND status = 'ACTIVE'
    LIMIT 1
    `,
    [wholesalerAccountId, perms.accountId]
  );
  if (!link.rows?.[0]) {
    return fail(
      403,
      "NOT_CONNECTED",
      "You must have an accepted connection with this wholesaler before placing an order."
    );
  }
  const productIds = [
    ...new Set(
      items
        .map((x) => clean(x.product_id || x.productId || x.catalog_id || x.catalogId))
        .filter(Boolean)
    )
  ];
  if (!productIds.length) return fail(400, "VALIDATION_ERROR", "product_id is required for each line.");

  const requestedBatchIds = [
    ...new Set(items.map((x) => clean(x.batch_id || x.batchId)).filter(Boolean))
  ];

  const prod = await query(
    `
    SELECT
      p.id AS product_id,
      p.code AS product_code,
      p.name AS product_name,
      p.drug_name,
      p.packing,
      p.sales_gst,
      COALESCE(p.is_discount_enabled, true) AS is_discount_enabled
    FROM products p
    WHERE p.account_id = $1
      AND p.deleted_at IS NULL
      AND p.id = ANY($2::uuid[])
    `,
    [wholesalerAccountId, productIds]
  );
  if ((prod.rows || []).length !== productIds.length) {
    return fail(400, "VALIDATION_ERROR", "One or more products are unavailable from this wholesaler.");
  }

  const lineByProduct = new Map((prod.rows || []).map((x) => [String(x.product_id), x]));

  const batchById = new Map();
  if (requestedBatchIds.length) {
    const batchRes = await query(
      `
      SELECT
        b.id AS batch_id,
        b.product_id,
        b.batch_no,
        b.expiry_date,
        b.mrp,
        COALESCE(b.sales_rate, b.mrp, 0)::numeric(14,4) AS unit_price,
        COALESCE(b.current_stock, 0)::numeric(14,3) AS current_stock,
        COALESCE(b.is_hold, false) AS is_hold,
        COALESCE(b.stockable, true) AS stockable,
        COALESCE(b.is_discount_enabled, true) AS is_discount_enabled,
        COALESCE(b.is_net, false) AS is_net,
        b.discount_sales,
        b.retail_discount_percent,
        b.net_discount_percent,
        b.expiry_date
      FROM product_batches b
      WHERE b.account_id = $1
        AND b.deleted_at IS NULL
        AND b.id = ANY($2::uuid[])
      `,
      [wholesalerAccountId, requestedBatchIds]
    );
    for (const b of batchRes.rows || []) batchById.set(String(b.batch_id), b);
  }

  // FEFO fallback rate when retailer does not pick a batch
  const fefoRes = await query(
    `
    SELECT DISTINCT ON (product_id)
      product_id,
      id AS batch_id,
      batch_no,
      expiry_date,
      mrp,
      COALESCE(sales_rate, mrp, 0)::numeric(14,4) AS unit_price,
      COALESCE(current_stock, 0)::numeric(14,3) AS current_stock,
      COALESCE(is_discount_enabled, true) AS is_discount_enabled,
      COALESCE(is_net, false) AS is_net,
      discount_sales,
      retail_discount_percent,
      net_discount_percent
    FROM product_batches
    WHERE account_id = $1
      AND deleted_at IS NULL
      AND product_id = ANY($2::uuid[])
      AND COALESCE(is_hold, false) = false
      AND COALESCE(stockable, true) = true
      AND expiry_date > CURRENT_DATE
      AND COALESCE(current_stock, 0) > 0
    ORDER BY product_id, expiry_date ASC NULLS LAST, created_at DESC
    `,
    [wholesalerAccountId, productIds]
  );
  const fefoByProduct = new Map((fefoRes.rows || []).map((x) => [String(x.product_id), x]));

  const out = [];
  const qtyByBatch = new Map();
  for (const raw of items) {
    const productId = clean(raw.product_id || raw.productId || raw.catalog_id || raw.catalogId);
    const qty = Math.max(0, Number(raw.qty || raw.quantity || 0) || 0);
    const requestedBatchId = clean(raw.batch_id || raw.batchId);
    const p = lineByProduct.get(productId);
    if (!p) return fail(400, "VALIDATION_ERROR", "Invalid product.");
    if (!(qty > 0)) return fail(400, "VALIDATION_ERROR", `Quantity must be > 0 for ${p.product_name}.`);

    let batch = null;
    if (requestedBatchId) {
      batch = batchById.get(requestedBatchId) || null;
      if (!batch) {
        return fail(400, "VALIDATION_ERROR", `Batch not found for ${p.product_name}.`);
      }
      if (String(batch.product_id) !== String(productId)) {
        return fail(400, "VALIDATION_ERROR", `Batch does not belong to ${p.product_name}.`);
      }
      if (batch.is_hold || !batch.stockable) {
        return fail(400, "VALIDATION_ERROR", `Batch ${batch.batch_no || requestedBatchId} is not sellable.`);
      }
      if (batch.expiry_date && new Date(batch.expiry_date) <= new Date(new Date().toDateString())) {
        return fail(400, "VALIDATION_ERROR", `Batch ${batch.batch_no || requestedBatchId} is expired.`);
      }
      if (!(n(batch.current_stock) > 0)) {
        return fail(409, "INSUFFICIENT_STOCK", `Batch ${batch.batch_no || requestedBatchId} has no stock.`);
      }
    } else {
      batch = fefoByProduct.get(productId) || null;
    }

    const unitPrice = n(batch?.unit_price);
    if (!(unitPrice > 0)) {
      return fail(400, "VALIDATION_ERROR", `No sellable rate configured for ${p.product_name}. Add a batch with sales rate.`);
    }

    if (batch?.batch_id) {
      const prev = qtyByBatch.get(String(batch.batch_id)) || 0;
      const nextQty = prev + qty;
      if (n(batch.current_stock) < nextQty) {
        return fail(
          409,
          "INSUFFICIENT_STOCK",
          `Not enough stock on batch ${batch.batch_no || batch.batch_id} for ${p.product_name}. Available ${n(batch.current_stock)}.`
        );
      }
      qtyByBatch.set(String(batch.batch_id), nextQty);
    }

    const gross = unitPrice * qty;
    const discountPercent = marketplaceDiscountPercent(p, batch);
    const discountAmount = round2(gross * (discountPercent / 100));
    const taxableAmount = round2(gross - discountAmount);
    const gstPercent = n(p.sales_gst);
    const gstAmount = round2(taxableAmount * (gstPercent / 100));
    const lineTotal = round2(taxableAmount + gstAmount);
    out.push({
      product_id: p.product_id,
      product_code: p.product_code,
      product_name: p.product_name,
      drug_name: p.drug_name || null,
      packing: p.packing || null,
      batch_id: batch?.batch_id || null,
      batch_no: batch?.batch_no || null,
      ordered_qty: qty,
      unit_price: round2(unitPrice),
      mrp: batch?.mrp != null ? round2(batch.mrp) : null,
      discount_percent: discountPercent,
      discount_amount: discountAmount,
      taxable_amount: taxableAmount,
      gst_percent: gstPercent,
      gst_amount: gstAmount,
      line_total: lineTotal
    });
  }

  const subtotal = round2(out.reduce((s, x) => s + n(x.unit_price) * n(x.ordered_qty), 0));
  const totalDiscount = round2(out.reduce((s, x) => s + n(x.discount_amount), 0));
  const totalGst = round2(out.reduce((s, x) => s + n(x.gst_amount), 0));
  const totalAmount = round2(out.reduce((s, x) => s + n(x.line_total), 0));

  try {
    const data = await withTransaction(async (q) => {
      const orderNumber = await nextOrderNumber(q, wholesalerAccountId);
      const orderIns = await q(
        `
        INSERT INTO orders (
          order_number, retailer_account_id, retailer_firm_name,
          wholesaler_account_id, wholesaler_firm_name, status,
          subtotal, total_discount, total_gst, total_amount, retailer_notes
        )
        VALUES ($1,$2,$3,$4,$5,'PENDING',$6,$7,$8,$9,$10)
        RETURNING *
        `,
        [
          orderNumber,
          perms.accountId,
          clean(actor?.firm_name) || clean(actor?.full_name) || "Retailer",
          wholesalerAccountId,
          clean(wholesaler?.firm_name) || clean(wholesaler?.full_name) || "Wholesaler",
          subtotal,
          totalDiscount,
          totalGst,
          totalAmount,
          retailerNotes
        ]
      );
      const order = orderIns.rows?.[0];

      for (const it of out) {
        await q(
          `
          INSERT INTO order_items (
            order_id, account_id, product_id, product_code, product_name, drug_name, packing,
            batch_id, batch_no,
            ordered_qty, unit_price, mrp, discount_percent, discount_amount, gst_percent, gst_amount, taxable_amount, line_total
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
          `,
          [
            order.id,
            wholesalerAccountId,
            it.product_id,
            it.product_code,
            it.product_name,
            it.drug_name,
            it.packing,
            it.batch_id,
            it.batch_no,
            it.ordered_qty,
            it.unit_price,
            it.mrp,
            it.discount_percent,
            it.discount_amount,
            it.gst_percent,
            it.gst_amount,
            it.taxable_amount,
            it.line_total
          ]
        );
      }

      await createInAppNotification(
        q,
        wholesalerAccountId,
        wholesalerAccountId,
        "NEW_ORDER",
        `New order ${order.order_number}`,
        `${clean(actor?.firm_name) || clean(actor?.full_name) || "Retailer"} placed an order of ₹${totalAmount.toFixed(2)}.`,
        { order_id: order.id }
      );
      return { order };
    });
    if (data?.err) return data.err;
    return created(data, { message: "Order placed." });
  } catch {
    return fail(500, "INTERNAL_ERROR", "Failed to place order.");
  }
}

module.exports = { handler };
