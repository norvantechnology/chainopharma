-- Party master (vendors) is available to wholesalers and retailers.
-- Divisions stay selectable on purchase for both roles so products can be filtered.

UPDATE permission_resources
SET display_name = 'Party',
    description = 'Manage purchase parties / suppliers'
WHERE resource = 'VENDORS';

UPDATE permission_resources
SET display_name = 'Party Payments',
    description = 'Record payments to purchase parties'
WHERE resource = 'VENDOR_PAYMENTS';

-- Wholesaler staff roles that already manage divisions also get Party.
INSERT INTO user_role_permissions (role_id, resource, can_add, can_view, can_update, can_delete)
SELECT role_id, 'VENDORS', can_add, can_view, can_update, can_delete
FROM user_role_permissions
WHERE resource = 'DIVISIONS'
ON CONFLICT (role_id, resource) DO NOTHING;

-- Retailer staff roles that already manage parties also get Divisions for purchase filtering.
INSERT INTO user_role_permissions (role_id, resource, can_add, can_view, can_update, can_delete)
SELECT role_id, 'DIVISIONS', can_add, can_view, can_update, can_delete
FROM user_role_permissions
WHERE resource = 'VENDORS'
ON CONFLICT (role_id, resource) DO NOTHING;
