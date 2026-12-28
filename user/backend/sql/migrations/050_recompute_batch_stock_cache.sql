-- Recompute product_batches.current_stock from the inventory ledger.
-- Needed after order accept / purchase-from-order double-applied stock
-- (manual UPDATE plus INSERT trigger trg_inventory_txns_update_stock).

UPDATE product_batches pb
SET current_stock      = COALESCE((SELECT SUM(qty)      FROM inventory_txns WHERE batch_id = pb.id), 0),
    current_free_stock = COALESCE((SELECT SUM(free_qty) FROM inventory_txns WHERE batch_id = pb.id), 0),
    updated_at         = now();
