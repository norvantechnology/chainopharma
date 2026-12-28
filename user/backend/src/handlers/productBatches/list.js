const { ok, fail } = require("../../shared/response");
const { query } = require("../../shared/db");
const { requireApprovedUser } = require("../../shared/auth");
const { getPermissionsForUser } = require("../../shared/permissions");
const { getSortFromEvent, buildOrderBy } = require("../../shared/sort");
const { computeExpiryStatus } = require("../../shared/productBatchCalc");

function clean(v) {
  return String(v ?? "").trim();
}

function getQs(event, key) {
  const qs = event?.queryStringParameters || {};
  return clean(qs?.[key]);
}

function truthy(v) {
  return ["1", "true", "yes", "y"].includes(String(v || "").trim().toLowerCase());
}

function parsePagination(qs = {}) {
  const page = Math.max(1, Number(qs.page) || 1);
  // Default 50; allow up to 500 for inventory UIs that request large pages.
  const limit = Math.min(500, Math.max(1, Number(qs.limit) || 50));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function paginationMeta(page, limit, total) {
  const totalPages = Math.max(1, Math.ceil(Number(total || 0) / limit) || 1);
  return {
    pagination: {
      page,
      limit,
      total: Number(total || 0),
      total_pages: totalPages,
      has_next: page < totalPages,
      has_prev: page > 1
    }
  };
}

async function getActorRole(accountId) {
  const r = await query(
    `
    SELECT r.code AS role_code
    FROM app_users u
    JOIN roles r ON r.id = u.role_id
    WHERE u.id = $1
    LIMIT 1
    `,
    [accountId]
  );
  return String(r.rows?.[0]?.role_code || "").toUpperCase();
}

/**
 * Resolve which account's batches to list.
 * - Own inventory: account_id = caller
 * - product_id of a linked wholesaler product (retailer): that wholesaler's batches
 */
async function resolveScope(event, ctx) {
  const productId =
    getQs(event, "product_id") ||
    getQs(event, "productId") ||
    getQs(event, "product") ||
    getQs(event, "id");
  const sellableRequested = truthy(getQs(event, "sellable"));

  if (!productId) {
    return {
      ok: true,
      productId: "",
      batchAccountId: ctx.accountId,
      marketplace: false,
      sellable: sellableRequested,
      product: null
    };
  }

  const prodRes = await query(
    `
    SELECT id, account_id, code, name, drug_name, packing, sales_gst, deleted_at
    FROM products
    WHERE id = $1
      AND deleted_at IS NULL
    LIMIT 1
    `,
    [productId]
  );
  const product = prodRes.rows?.[0];
  if (!product) {
    return { ok: false, resp: fail(404, "NOT_FOUND", "Product not found.") };
  }

  const productAccountId = String(product.account_id);
  if (productAccountId === String(ctx.accountId)) {
    return {
      ok: true,
      productId,
      batchAccountId: ctx.accountId,
      marketplace: false,
      sellable: sellableRequested,
      product
    };
  }

  // Cross-account: retailer ordering from wholesaler catalog
  const role = await getActorRole(ctx.accountId);
  if (role !== "RETAILER") {
    return {
      ok: false,
      resp: fail(403, "FORBIDDEN", "You can only list batches for products in your account.")
    };
  }

  const linkRes = await query(
    `
    SELECT id, status, discount_percent, wholesaler_account_id
    FROM wholesaler_retailer_links
    WHERE wholesaler_account_id = $1
      AND retailer_account_id = $2
      AND status = 'ACTIVE'
    LIMIT 1
    `,
    [productAccountId, ctx.accountId]
  );
  if (!linkRes.rows?.[0]) {
    return {
      ok: false,
      resp: fail(
        403,
        "NOT_CONNECTED",
        "You must have an accepted connection with this wholesaler to view product batches."
      )
    };
  }

  return {
    ok: true,
    productId,
    batchAccountId: productAccountId,
    marketplace: true,
    // Marketplace always applies website sellable rules
    sellable: true,
    product,
    link: linkRes.rows[0]
  };
}

async function handler(event) {
  const auth = await requireApprovedUser(event);
  if (!auth.ok) return auth.resp;

  const actorId = String(auth.claims?.sub || "");
  const permCtx = await getPermissionsForUser(actorId);
  if (!permCtx.accountId) return fail(400, "BAD_REQUEST", "account not found");
  const isOwner = Boolean(permCtx.isAccountOwner);
  const perms = permCtx.permissions || {};
  const canViewBatches = isOwner || Boolean(perms?.PRODUCT_BATCHES?.VIEW);
  const canUseSales = isOwner || Boolean(perms?.SALES_INVOICES?.VIEW || perms?.SALES_INVOICES?.ADD || perms?.SALES_INVOICES?.UPDATE);
  const canUsePurchase = isOwner || Boolean(perms?.PURCHASE_INVOICES?.VIEW || perms?.PURCHASE_INVOICES?.ADD || perms?.PURCHASE_INVOICES?.UPDATE);
  const canOrder =
    isOwner ||
    Boolean(
      perms?.ORDERS?.VIEW ||
        perms?.ORDERS?.ADD ||
        perms?.WHOLESALER_LINKS?.VIEW ||
        perms?.PURCHASE_ORDERS?.VIEW
    );
  if (!canViewBatches && !canUseSales && !canUsePurchase && !canOrder) {
    return fail(403, "FORBIDDEN", "You do not have permission to view batches");
  }
  const ctx = permCtx;

  let scope;
  try {
    scope = await resolveScope(event, ctx);
  } catch {
    return fail(500, "INTERNAL_ERROR", "Failed to resolve product batches scope.");
  }
  if (!scope.ok) return scope.resp;

  // Marketplace / order sheet access: ORDERS or WHOLESALER_LINKS is enough
  if (scope.marketplace && !canOrder && !canViewBatches) {
    return fail(403, "FORBIDDEN", "You do not have permission to view wholesaler batches");
  }
  if (!scope.marketplace && !canViewBatches && !canUseSales && !canUsePurchase) {
    return fail(403, "FORBIDDEN", "You do not have permission to view batches");
  }

  const qs = event?.queryStringParameters || {};
  const { page, limit, offset } = parsePagination(qs);
  const batchId = getQs(event, "batch_id") || getQs(event, "batchId");
  const sort = getSortFromEvent(event);
  const orderBy =
    clean(scope.productId) && !clean(sort.sortBy)
      ? ` ORDER BY pb.expiry_date ASC NULLS LAST, pb.batch_no ASC `
      : buildOrderBy({
          sortBy: sort.sortBy,
          sortDir: sort.sortDir,
          allowed: {
            created_at: "pb.created_at",
            product_name: "pb.product_name",
            batch_no: "pb.batch_no",
            expiry_date: "pb.expiry_date",
            mrp: "pb.mrp",
            purchase_rate: "pb.purchase_rate",
            sales_rate: "pb.sales_rate",
            updated_at: "pb.updated_at"
          },
          fallback: "pb.created_at DESC"
        });

  const expiry = getQs(event, "expiry").toUpperCase();
  const stockable = getQs(event, "stockable").toUpperCase();
  const hold = getQs(event, "hold").toUpperCase();
  const q = getQs(event, "q") || getQs(event, "search") || getQs(event, "key");
  const divisionId = getQs(event, "division_id") || getQs(event, "divisionId");
  const mfgCompanyId = getQs(event, "mfg_company_id") || getQs(event, "mfgCompanyId");
  const respectStockReportLock = truthy(getQs(event, "respect_mfg_stock_report_lock"));
  const showLockedMfg = truthy(getQs(event, "show_locked_mfg"));

  const where = [`pb.account_id = $1`, `pb.deleted_at IS NULL`];
  const args = [scope.batchAccountId];
  let i = 2;

  if (scope.sellable) {
    // Website sellable rules for order / marketplace
    where.push(`COALESCE(pb.is_hold, false) = false`);
    where.push(`COALESCE(p.stockable, pb.stockable, true) = true`);
    where.push(`pb.expiry_date IS NOT NULL AND pb.expiry_date > CURRENT_DATE`);
    where.push(`COALESCE(pb.current_stock, 0) > 0`);
  } else {
    if (expiry === "EXPIRED") {
      where.push(`expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE`);
    } else if (expiry === "NEAR") {
      where.push(`expiry_date IS NOT NULL AND expiry_date >= CURRENT_DATE AND expiry_date <= (CURRENT_DATE + INTERVAL '30 days')`);
    } else if (expiry === "NEAR_EXPIRY") {
      where.push(`expiry_date IS NOT NULL AND expiry_date >= CURRENT_DATE AND expiry_date <= (CURRENT_DATE + INTERVAL '90 days')`);
    } else if (expiry === "VALID") {
      where.push(`expiry_date IS NOT NULL AND expiry_date > (CURRENT_DATE + INTERVAL '30 days')`);
    } else if (expiry === "ACTIVE") {
      where.push(`expiry_date IS NOT NULL AND expiry_date > (CURRENT_DATE + INTERVAL '90 days')`);
    }

    if (stockable === "STOCKABLE") {
      where.push(`COALESCE(p.stockable, pb.stockable) IS TRUE`);
    } else if (stockable === "NON_STOCKABLE") {
      where.push(`COALESCE(p.stockable, pb.stockable) IS FALSE`);
    }

    if (hold === "HOLD") {
      where.push(`pb.is_hold IS TRUE`);
    } else if (hold === "NOT_HOLD") {
      where.push(`pb.is_hold IS FALSE`);
    }
  }

  if (q) {
    where.push(`(pb.product_name ILIKE $${i} OR pb.batch_no ILIKE $${i} OR pb.product_code ILIKE $${i} OR pb.barcode ILIKE $${i})`);
    args.push(`%${q}%`);
    i += 1;
  }
  if (scope.productId) {
    where.push(`pb.product_id = $${i}`);
    args.push(scope.productId);
    i += 1;
  }
  if (batchId) {
    where.push(`pb.id = $${i}`);
    args.push(batchId);
    i += 1;
  }
  if (divisionId) {
    where.push(`COALESCE(p.division_id, pb.division_id) = $${i}`);
    args.push(divisionId);
    i += 1;
  }
  if (mfgCompanyId) {
    where.push(`p.mfg_company_id = $${i}`);
    args.push(mfgCompanyId);
    i += 1;
  }
  if (respectStockReportLock && !showLockedMfg) {
    where.push(`(mc.id IS NULL OR mc.stock_report_lock IS DISTINCT FROM TRUE)`);
  }

  const whereSql = where
    .map((w) =>
      w.startsWith("COALESCE(") || /\bpb\./.test(w) || /\bp\./.test(w) || /\bmc\./.test(w) || /\bdiv\./.test(w)
        ? w
        : w.replace(/\baccount_id\b/g, "pb.account_id").replace(/\bdeleted_at\b/g, "pb.deleted_at").replace(/\bexpiry_date\b/g, "pb.expiry_date")
    )
    .join(" AND ");

  try {
    const countRes = await query(
      `
      SELECT COUNT(*)::int AS c
      FROM product_batches pb
      INNER JOIN products p ON p.id = pb.product_id AND p.account_id = pb.account_id AND p.deleted_at IS NULL
      LEFT JOIN mfg_companies mc ON mc.id = p.mfg_company_id AND mc.account_id = p.account_id AND mc.deleted_at IS NULL
      WHERE ${whereSql}
      `,
      args
    );
    const total = Number(countRes.rows?.[0]?.c || 0);

    const listArgs = [...args];
    listArgs.push(limit);
    const limitIdx = listArgs.length;
    listArgs.push(offset);
    const offsetIdx = listArgs.length;

    const res = await query(
      `
      SELECT
        pb.id,
        pb.id AS batch_id,
        pb.product_id,
        pb.account_id AS wholesaler_account_id,
        pb.vendor_id,
        pb.division_id,
        COALESCE(pdiv.name, div.name) AS division_name,
        COALESCE(pdiv.code, div.code) AS division_code,
        COALESCE(p.division_id, pb.division_id) AS product_division_id,
        p.mfg_company_id,
        mc.name AS mfg_company_name,
        mc.short_name AS mfg_short_name,
        mc.stock_report_lock AS mfg_stock_report_lock,
        pb.product_code,
        pb.product_name,
        pb.drug_name,
        pb.batch_no,
        pb.barcode,
        pb.expiry_date,
        pb.mfg_date,
        pb.mrp,
        pb.purchase_rate,
        pb.sales_rate,
        COALESCE(pb.sales_rate, pb.mrp, 0)::numeric(14,4) AS unit_price,
        pb.retail_rate,
        pb.special_rate_1,
        pb.special_rate_2,
        pb.loose_stock,
        pb.loose_unit_name,
        COALESCE(pb.packing_units, 10) AS packing_units,
        pb.net_rate,
        pb.landing_cost,
        pb.discount_sales,
        pb.discount_purchase,
        pb.retail_discount_percent,
        pb.net_discount_percent,
        COALESCE(p.sales_scheme, pb.sales_scheme) AS sales_scheme,
        COALESCE(p.scheme_qty_paid, pb.scheme_qty_paid) AS scheme_qty_paid,
        COALESCE(p.scheme_qty_free, pb.scheme_qty_free) AS scheme_qty_free,
        COALESCE(p.sales_gst, pb.sales_gst) AS sales_gst,
        COALESCE(p.purchase_gst, pb.purchase_gst) AS purchase_gst,
        p.hsn_code,
        pb.opening_stock,
        pb.open_stock_free_qty,
        COALESCE(p.stockable, pb.stockable) AS stockable,
        COALESCE(p.conversion_unit, pb.conversion_unit::text) AS conversion_unit,
        COALESCE(p.packing, pb.packing) AS packing,
        COALESCE(p.bulk_pack, pb.bulk_pack) AS bulk_pack,
        COALESCE(p.case_pack, pb.case_pack) AS case_pack,
        COALESCE(p.is_discount_enabled, pb.is_discount_enabled) AS is_discount_enabled,
        pb.is_hold,
        COALESCE(p.is_half_scheme, pb.is_half_scheme) AS is_half_scheme,
        pb.is_net,
        pb.is_non_editable_free_qty,
        COALESCE(p.is_control, pb.is_control) AS is_control,
        pb.low_stock_alert_enabled,
        pb.low_stock_threshold,
        pb.created_at,
        pb.updated_at,
        COALESCE(pb.current_stock, 0)::numeric(14,3) AS current_stock,
        COALESCE(pb.current_free_stock, 0)::numeric(14,3) AS current_free_stock,
        COALESCE(st.qty, pb.current_stock, 0)::numeric(12, 3) AS stock_billable_qty,
        COALESCE(st.free_qty, pb.current_free_stock, 0)::numeric(12, 3) AS stock_free_qty,
        (COALESCE(st.qty, pb.current_stock, 0) + COALESCE(st.free_qty, pb.current_free_stock, 0))::numeric(12, 3) AS total_stock,
        (
          COALESCE(pb.low_stock_alert_enabled, false)
          AND (COALESCE(st.qty, pb.current_stock, 0) + COALESCE(st.free_qty, pb.current_free_stock, 0)) <= COALESCE(pb.low_stock_threshold, 0)
        ) AS batch_low_stock,
        EXISTS (
          SELECT 1
          FROM inventory_txns it
          WHERE it.account_id = pb.account_id
            AND it.batch_id = pb.id
            AND it.txn_type::text <> 'OPENING'
          LIMIT 1
        ) AS opening_stock_locked
      FROM product_batches pb
      INNER JOIN products p ON p.id = pb.product_id AND p.account_id = pb.account_id AND p.deleted_at IS NULL
      LEFT JOIN divisions pdiv ON pdiv.id = p.division_id AND pdiv.account_id = p.account_id AND pdiv.deleted_at IS NULL
      LEFT JOIN divisions div ON div.id = pb.division_id AND div.account_id = pb.account_id AND div.deleted_at IS NULL
      LEFT JOIN mfg_companies mc ON mc.id = p.mfg_company_id AND mc.account_id = p.account_id AND mc.deleted_at IS NULL
      LEFT JOIN (
        SELECT
          batch_id,
          SUM(COALESCE(qty, 0))::numeric(12,3) AS qty,
          SUM(COALESCE(free_qty, 0))::numeric(12,3) AS free_qty
        FROM inventory_txns
        WHERE account_id = $1
        GROUP BY batch_id
      ) st ON st.batch_id = pb.id
      WHERE ${whereSql}
      ${orderBy}
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      listArgs
    );

    const items = (res.rows || []).map((r) => ({
      ...r,
      expiry_status: computeExpiryStatus(r.expiry_date)
    }));

    const meta = {
      ...paginationMeta(page, limit, total),
      scope: scope.marketplace ? "wholesaler" : "own",
      sellable: Boolean(scope.sellable),
      product_id: scope.productId || null,
      wholesaler_account_id: scope.marketplace ? scope.batchAccountId : null
    };

    return ok({ items }, meta);
  } catch (e) {
    console.error("[productBatches:list]", e);
    return fail(500, "INTERNAL_ERROR", "Failed to list product batches.");
  }
}

module.exports = { handler };
