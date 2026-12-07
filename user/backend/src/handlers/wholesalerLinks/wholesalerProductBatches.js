const { ok, fail } = require("../../shared/response");
const { requirePermission } = require("../../shared/auth");
const { getPermissionsForUser } = require("../../shared/permissions");
const { query } = require("../../shared/db");
const { clean, getAccountContextForUser } = require("../orders/_common");

/**
 * GET /wholesaler-links/{wholesalerAccountId}/products/{productId}/batches
 * Retailer: list sellable batches for one product of an ACTIVE wholesaler.
 */
async function handler(event) {
  const auth = await requirePermission(event, "WHOLESALER_LINKS", "VIEW");
  if (!auth.ok) return auth.resp;
  const actorId = String(auth.claims?.sub || "");
  const perms = await getPermissionsForUser(actorId);
  if (!perms.accountId) return fail(400, "BAD_REQUEST", "account not found");
  const actor = await getAccountContextForUser(actorId);
  if (String(actor?.role_code || "").toUpperCase() !== "RETAILER") {
    return fail(403, "FORBIDDEN", "Only retailer can view wholesaler batches.");
  }

  const wholesalerAccountId = clean(
    event?.pathParameters?.wholesalerAccountId || event?.pathParameters?.id
  );
  const productId = clean(event?.pathParameters?.productId);
  if (!wholesalerAccountId) return fail(400, "VALIDATION_ERROR", "wholesalerAccountId is required.");
  if (!productId) return fail(400, "VALIDATION_ERROR", "productId is required.");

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
      return fail(403, "NOT_CONNECTED", "You must have an accepted connection with this wholesaler.");
    }

    const prodRes = await query(
      `
      SELECT id, code, name, drug_name, packing, sales_gst
      FROM products
      WHERE account_id = $1
        AND id = $2
        AND deleted_at IS NULL
      LIMIT 1
      `,
      [wholesalerAccountId, productId]
    );
    const product = prodRes.rows?.[0];
    if (!product) return fail(404, "NOT_FOUND", "Product not found for this wholesaler.");

    const batchRes = await query(
      `
      SELECT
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
        AND b.product_id = $2
        AND b.deleted_at IS NULL
        AND COALESCE(b.is_hold, false) = false
        AND COALESCE(b.stockable, true) = true
        AND b.expiry_date > CURRENT_DATE
        AND COALESCE(b.current_stock, 0) > 0
      ORDER BY b.expiry_date ASC NULLS LAST, b.created_at DESC
      `,
      [wholesalerAccountId, productId]
    );

    return ok({
      link: {
        id: link.id,
        status: link.status,
        wholesaler_account_id: link.wholesaler_account_id,
        discount_percent: link.discount_percent,
        credit_days: link.credit_days,
        credit_limit: link.credit_limit
      },
      product: {
        product_id: product.id,
        product_code: product.code,
        product_name: product.name,
        drug_name: product.drug_name,
        packing: product.packing,
        sales_gst: product.sales_gst
      },
      items: batchRes.rows || []
    });
  } catch {
    return fail(500, "INTERNAL_ERROR", "Failed to load wholesaler product batches.");
  }
}

module.exports = { handler };
