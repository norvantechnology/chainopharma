const { ok, fail } = require("../../shared/response");
const { requirePermission } = require("../../shared/auth");
const { getPermissionsForUser } = require("../../shared/permissions");
const { query } = require("../../shared/db");
const { clean, getAccountContextForUser } = require("../orders/_common");
const { parsePagination, paginationMeta } = require("./_pagination");

function sellableBatchWhere(alias = "") {
  const p = alias ? `${alias}.` : "";
  return `
  ${p}deleted_at IS NULL
  AND COALESCE(${p}is_hold, false) = false
  AND COALESCE(${p}stockable, true) = true
  AND ${p}expiry_date > CURRENT_DATE
  AND COALESCE(${p}current_stock, 0) > 0
`;
}

/**
 * GET /wholesaler-links/{wholesalerAccountId}/products
 * Retailer: list products of an ACTIVE wholesaler, each with sellable batches[].
 */
async function handler(event) {
  const auth = await requirePermission(event, "WHOLESALER_LINKS", "VIEW");
  if (!auth.ok) return auth.resp;
  const actorId = String(auth.claims?.sub || "");
  const perms = await getPermissionsForUser(actorId);
  if (!perms.accountId) return fail(400, "BAD_REQUEST", "account not found");
  const actor = await getAccountContextForUser(actorId);
  if (String(actor?.role_code || "").toUpperCase() !== "RETAILER") {
    return fail(403, "FORBIDDEN", "Only retailer can view wholesaler products.");
  }

  const wholesalerAccountId = clean(
    event?.pathParameters?.wholesalerAccountId || event?.pathParameters?.id
  );
  if (!wholesalerAccountId) {
    return fail(400, "VALIDATION_ERROR", "wholesalerAccountId is required.");
  }

  const qs = event?.queryStringParameters || {};
  const { page, limit, offset } = parsePagination(qs);
  const search = clean(qs.search || qs.q);

  try {
    const linkRes = await query(
      `
      SELECT id, status, discount_percent, credit_days, credit_limit, wholesaler_account_id
      FROM wholesaler_retailer_links
      WHERE wholesaler_account_id = $1
        AND retailer_account_id = $2
        AND status = 'ACTIVE'
      LIMIT 1
      `,
      [wholesalerAccountId, perms.accountId]
    );
    const link = linkRes.rows?.[0];
    if (!link) {
      return fail(
        403,
        "NOT_CONNECTED",
        "You must have an accepted connection with this wholesaler."
      );
    }

    const baseFilters = ["p.account_id = $1", "p.deleted_at IS NULL"];
    const filterParams = [wholesalerAccountId];
    if (search) {
      filterParams.push(`%${search}%`);
      baseFilters.push(
        `(p.name ILIKE $2 OR p.code ILIKE $2 OR COALESCE(p.drug_name, '') ILIKE $2)`
      );
    }
    const whereSql = baseFilters.join(" AND ");

    const countRes = await query(
      `
      SELECT COUNT(*)::int AS c
      FROM products p
      WHERE ${whereSql}
      `,
      filterParams
    );
    const total = Number(countRes.rows?.[0]?.c || 0);

    const listParams = [wholesalerAccountId, link.discount_percent];
    const listFilters = ["p.account_id = $1", "p.deleted_at IS NULL"];
    if (search) {
      listParams.push(`%${search}%`);
      listFilters.push(
        `(p.name ILIKE $3 OR p.code ILIKE $3 OR COALESCE(p.drug_name, '') ILIKE $3)`
      );
    }
    listParams.push(limit);
    const limitIdx = listParams.length;
    listParams.push(offset);
    const offsetIdx = listParams.length;

    const r = await query(
      `
      WITH sellable AS (
        SELECT
          product_id,
          id AS batch_id,
          batch_no,
          expiry_date,
          mfg_date,
          mrp,
          COALESCE(sales_rate, mrp, 0)::numeric(14,4) AS sales_rate,
          COALESCE(sales_rate, mrp, 0)::numeric(14,4) AS unit_price,
          COALESCE(current_stock, 0)::numeric(14,3) AS current_stock,
          COALESCE(current_free_stock, 0)::numeric(14,3) AS current_free_stock,
          packing_units,
          created_at
        FROM product_batches
        WHERE account_id = $1
          AND ${sellableBatchWhere()}
      ),
      stock AS (
        SELECT product_id, COALESCE(SUM(current_stock), 0)::numeric(14,3) AS current_stock
        FROM sellable
        GROUP BY product_id
      ),
      rate AS (
        SELECT DISTINCT ON (product_id)
          product_id,
          sales_rate,
          mrp
        FROM sellable
        ORDER BY product_id, expiry_date ASC NULLS LAST, created_at DESC
      )
      SELECT
        p.id AS product_id,
        p.id,
        p.account_id AS wholesaler_account_id,
        p.code AS product_code,
        p.name AS product_name,
        p.drug_name,
        p.packing,
        COALESCE(rate.sales_rate, rate.mrp, 0)::numeric(14,4) AS sales_rate,
        COALESCE(rate.sales_rate, rate.mrp, 0)::numeric(14,4) AS unit_price,
        rate.mrp,
        1 AS min_order_qty,
        NULL::numeric AS max_order_qty,
        p.sales_gst,
        COALESCE(stock.current_stock, 0) AS current_stock,
        $2::numeric AS retailer_discount_percent
      FROM products p
      LEFT JOIN stock ON stock.product_id = p.id
      LEFT JOIN rate ON rate.product_id = p.id
      WHERE ${listFilters.join(" AND ")}
      ORDER BY p.name ASC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      listParams
    );

    const items = r.rows || [];
    const productIds = items.map((x) => x.product_id).filter(Boolean);

    const batchesByProduct = new Map();
    if (productIds.length) {
      const batchRes = await query(
        `
        SELECT
          b.product_id,
          b.id AS batch_id,
          b.id,
          b.batch_no,
          b.expiry_date,
          b.mfg_date,
          b.mrp,
          COALESCE(b.sales_rate, b.mrp, 0)::numeric(14,4) AS sales_rate,
          COALESCE(b.sales_rate, b.mrp, 0)::numeric(14,4) AS unit_price,
          COALESCE(b.current_stock, 0)::numeric(14,3) AS current_stock,
          COALESCE(b.current_free_stock, 0)::numeric(14,3) AS current_free_stock,
          b.packing_units,
          b.is_hold,
          b.stockable
        FROM product_batches b
        WHERE b.account_id = $1
          AND b.product_id = ANY($2::uuid[])
          AND ${sellableBatchWhere("b")}
        ORDER BY b.product_id ASC, b.expiry_date ASC NULLS LAST, b.created_at DESC
        `,
        [wholesalerAccountId, productIds]
      );
      for (const b of batchRes.rows || []) {
        const key = String(b.product_id);
        if (!batchesByProduct.has(key)) batchesByProduct.set(key, []);
        batchesByProduct.get(key).push(b);
      }
    }

    const itemsWithBatches = items.map((p) => {
      const batches = batchesByProduct.get(String(p.product_id)) || [];
      return {
        ...p,
        batch_count: batches.length,
        batches
      };
    });

    return ok(
      {
        link: {
          id: link.id,
          status: link.status,
          wholesaler_account_id: link.wholesaler_account_id,
          discount_percent: link.discount_percent,
          credit_days: link.credit_days,
          credit_limit: link.credit_limit
        },
        items: itemsWithBatches
      },
      paginationMeta(page, limit, total)
    );
  } catch {
    return fail(500, "INTERNAL_ERROR", "Failed to load wholesaler products.");
  }
}

module.exports = { handler };
