function n(v) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

/** Marketplace discount comes from product/batch fields only. */
export function marketplaceDiscountPercent(row) {
  if (!row) return 0;
  if (row.is_discount_enabled === false) return 0;
  if (row.is_net) {
    const net = n(row.net_discount_percent);
    if (net > 0) return Math.min(100, net);
  }
  const sales = n(row.discount_sales);
  if (sales > 0) return Math.min(100, sales);
  const retail = n(row.retail_discount_percent);
  if (retail > 0) return Math.min(100, retail);
  const explicit = n(row.discount_percent);
  if (explicit > 0) return Math.min(100, explicit);
  return 0;
}
