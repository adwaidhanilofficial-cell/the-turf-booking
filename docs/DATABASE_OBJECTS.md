# Database object index

Generated from local migrations on 2026-10-21. This is a source navigation index, not a live schema export. Later definitions supersede earlier ones. See each SQL file for full signatures, policies, grants and columns.

## 202609230001_initial_booking_schema.sql

- Tables: `public.venue_settings`, `public.bookings`, `public.booking_slots`.
- Functions: `public.get_booked_hours`, `public.create_booking`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: `auth.users(id)`, `public.venue_settings(id)`, `public.bookings(id)`.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927074501_customer_location.sql

- Tables: None explicitly declared.
- Functions: `public.create_booking`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927172954_admin_platform.sql

- Tables: `public.profiles`, `public.staff_permissions`, `public.venues`, `public.venue_hours`, `public.pricing_rules`, `public.venue_booking_settings`, `public.maintenance_blocks`, `public.venue_gallery`, `public.payments`, `public.gameplay_photos`, `public.admin_customer_notes`, `public.reviews`, `public.announcements`, `public.announcement_recipients`, `public.notifications`, `public.support_settings`, `public.policy_documents`, `public.exports`, `public.staff_invites`, `public.staff_logs`, `public.qr_scans`.
- Functions: `private.has_permission`, `private.new_profile`, `private.touch_updated`, `public.my_access`, `public.manage_profile`, `public.record_payment`, `public.set_booking_status`, `public.scan_booking`, `public.publish_announcement`.
- Triggers: `new_profile`.
- Named policies: `profile_read`, `profile_edit`, `staff_read`, `staff_manage`, `public_read`, `admin_manage`, `maintenance_manage`, `booking_staff_read`, `payments_read`, `photos_read`, `photos_upload`, `photos_delete`, `notes_staff_only`, `review_read`, `review_create`, `review_reply`, `permitted`, `notifications_own`, `notifications_update`, `policies_read`, `policies_manage`, `logs_read`, `scans_read`, `image_read`, `image_insert`, `image_delete`.
- Foreign-key targets: `auth.users(id)`, `public.profiles(id)`, `public.venue_settings(id)`, `public.venues(id)`, `public.bookings(id)`, `public.announcements(id)`.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927174320_live_availability.sql

- Tables: None explicitly declared.
- Functions: `public.get_available_slots`, `public.get_booked_hours`, `public.create_booking`, `public.save_pricing`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927175511_availability_permissions_fixes.sql

- Tables: None explicitly declared.
- Functions: `public.get_available_slots`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927181001_access_revocation.sql

- Tables: None explicitly declared.
- Functions: `public.revoke_staff_invite`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260927181753_staff_identity_lookup.sql

- Tables: None explicitly declared.
- Functions: `public.revoke_staff_invite`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260929060507_guest_booking_location_lookup.sql

- Tables: None explicitly declared.
- Functions: `public.create_customer_booking`, `public.find_booking`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20260929130000_public_daily_booking_limit.sql

- Tables: None explicitly declared.
- Functions: `private.normalize_mobile`, `public.create_booking`, `public.booking_daily_limit`.
- Triggers: None explicitly declared.
- Named policies: None explicitly declared.
- Foreign-key targets: None explicitly declared.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.

## 20261010194535_connected_admin_operations.sql

- Tables: `public.payment_events`, `public.booking_events`, `public.faqs`.
- Functions: `private.is_finance_admin`, `private.refresh_financial_status`, `public.record_collection`, `public.review_payment`, `public.refund_collection`, `public.reconcile_collection`, `public.record_payment`, `private.slot_lock`, `private.block_conflict_guard`, `private.booking_slot_guard`, `public.update_booking`, `public.cancel_reservation`, `public.check_in_reservation`, `public.set_booking_status`, `public.update_customer_details`, `public.lookup_booking_reference`, `private.is_access_admin`, `public.manage_profile`, `public.refresh_operational_notifications`, `private.notify_maintenance`, `public.set_customer_tags`, `public.customer_communications`, `public.configure_staff_access`.
- Triggers: `bookings_slot_lock`, `blocks_slot_lock`, `blocks_conflict`, `booking_slot_block_check`, `maintenance_notice`.
- Named policies: `payment_events_read`, `booking_events_read`, `staff_manage`, `faq_read`, `faq_manage`.
- Foreign-key targets: `public.profiles(id)`, `public.payments(id)`, `public.bookings(id)`.

Some policies/triggers are generated in SQL loops: read the file for expanded coverage.
