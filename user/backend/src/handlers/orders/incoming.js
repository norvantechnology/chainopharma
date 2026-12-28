const { ok, fail } = require("../../shared/response");
const { requirePermission } = require("../../shared/auth");
const { getPermissionsForUser } = require("../../shared/permissions");
const { query } = require("../../shared/db");
const { clean, getAccountContextForUser } = require("./_common");

async function handler(event) {
  const auth = await requirePermission(event, "ORDERS", "VIEW");
  if (!auth.ok) return auth.resp;
  const actorId = String(auth.claims?.sub || "");
  const perms = await getPermissionsForUser(actorId);
  if (!perms.accountId) return fail(400, "BAD_REQUEST", "account not found");
  const actor = await getAccountContextForUser(actorId);
  if (String(actor?.role_code || "").toUpperCase() !== "WHOLESALER") {
    return fail(403, "FORBIDDEN", "Only wholesalers can view incoming orders.");
  }

  const qs = event?.queryStringParameters || {};
  const status = clean(qs.status).toUpperCase();
  const retailerId = clean(qs.retailer_account_id || qs.retailerAccountId);
  const search = clean(qs.search || qs.q);
  const page = Math.max(1, Number(qs.page || 1) || 1);
  const limit = Math.min(200, Math.max(1, Number(qs.limit || 20) || 20));
  const offset = (page - 1) * limit;

  const wh = ["wholesaler_account_id = $1"];
  const ps = [perms.accountId];
  if (status) {
    ps.push(status);
    wh.push(`status = $${ps.length}`);
  }
  if (retailerId) {
    ps.push(retailerId);
    wh.push(`retailer_account_id = $${ps.length}`);
  }
  if (search) {
    ps.push(`%${search}%`);
    wh.push(`(order_number ILIKE $${ps.length} OR retailer_firm_name ILIKE $${ps.length})`);
  }

  try {
    const totalR = await query(`SELECT COUNT(*)::int AS c FROM orders WHERE ${wh.join(" AND ")}`, ps);
    const rows = await query(
      `
      SELECT
        o.*,
        COALESCE(agg.ordered_items_count, 0)::int AS ordered_items_count,
        COALESCE(agg.ordered_qty_total, 0)::numeric(14,3) AS ordered_qty_total,
        COALESCE(agg.ordered_amount, o.total_amount, 0)::numeric(14,2) AS ordered_amount,
        CASE WHEN UPPER(o.status) IN ('ACCEPTED','DISPATCHED','DELIVERED') THEN COALESCE(agg.accepted_items_count, 0)::int ELSE NULL END AS accepted_items_count,
        CASE WHEN UPPER(o.status) IN ('ACCEPTED','DISPATCHED','DELIVERED') THEN COALESCE(agg.accepted_qty_total, 0)::numeric(14,3) ELSE NULL END AS accepted_qty_total,
        CASE WHEN UPPER(o.status) IN ('ACCEPTED','DISPATCHED','DELIVERED') THEN COALESCE(agg.accepted_amount, 0)::numeric(14,2) ELSE NULL END AS accepted_amount
      FROM orders o
      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) FILTER (WHERE COALESCE(oi.ordered_qty, 0) > 0) AS ordered_items_count,
          COALESCE(SUM(COALESCE(oi.ordered_qty, 0)), 0) AS ordered_qty_total,
          COALESCE(SUM(COALESCE(oi.line_total, 0)), 0) AS ordered_amount,
          COUNT(*) FILTER (WHERE COALESCE(oi.accepted_qty, 0) > 0) AS accepted_items_count,
          COALESCE(SUM(COALESCE(oi.accepted_qty, 0)), 0) AS accepted_qty_total,
          COALESCE(SUM(
            ROUND(
              (
                ROUND(COALESCE(oi.unit_price, 0) * COALESCE(oi.accepted_qty, 0), 2)
                - ROUND(ROUND(COALESCE(oi.unit_price, 0) * COALESCE(oi.accepted_qty, 0), 2) * (COALESCE(oi.discount_percent, 0) / 100.0), 2)
              ) * (1.0 + COALESCE(oi.gst_percent, 0) / 100.0),
              2
            )
          ), 0) AS accepted_amount
        FROM order_items oi
        WHERE oi.order_id = o.id
      ) agg ON true
      WHERE ${wh.join(" AND ")}
      ORDER BY o.placed_at DESC
      LIMIT $${ps.length + 1} OFFSET $${ps.length + 2}
      `,
      [...ps, limit, offset]
    );
    const total = Number(totalR.rows?.[0]?.c || 0);
    return ok({
      items: rows.rows || [],
      pagination: { page, limit, total, total_pages: Math.max(1, Math.ceil(total / limit)), has_next: page * limit < total, has_prev: page > 1 }
    });
  } catch {
    return fail(500, "INTERNAL_ERROR", "Failed to load incoming orders.");
  }
}

module.exports = { handler };

