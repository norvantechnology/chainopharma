-- Snapshot HSN on sales lines so GST HSN summaries stay tied to the invoice,
-- even if the product HSN is edited later.

ALTER TABLE sales_invoice_items
  ADD COLUMN IF NOT EXISTS hsn_code text;

UPDATE sales_invoice_items sii
SET hsn_code = NULLIF(TRIM(p.hsn_code), '')
FROM products p
WHERE p.id = sii.product_id
  AND p.account_id = sii.account_id
  AND COALESCE(NULLIF(TRIM(sii.hsn_code), ''), '') = ''
  AND NULLIF(TRIM(p.hsn_code), '') IS NOT NULL;

UPDATE purchase_invoice_items pii
SET hsn_code = NULLIF(TRIM(p.hsn_code), '')
FROM products p
WHERE p.id = pii.product_id
  AND p.account_id = pii.account_id
  AND COALESCE(NULLIF(TRIM(pii.hsn_code), ''), '') = ''
  AND NULLIF(TRIM(p.hsn_code), '') IS NOT NULL;
