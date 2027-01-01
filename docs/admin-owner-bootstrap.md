# WiZrd Labs owner bootstrap

The admin dashboard has no seeded administrator. Do not run this operation
until the intended owner's Auth user UUID has been independently verified.

In the Supabase SQL Editor, replace `<OWNER_USER_ID>` with that verified UUID
and run this statement once:

```sql
INSERT INTO public.admin_memberships (user_id, role, active)
VALUES ('<OWNER_USER_ID>'::uuid, 'owner', true);
```

The `admin_memberships` table has no browser-role grants or customer-facing
policies. Do not use `user_metadata` as an authorization source. To revoke
owner access, an authorized database administrator can set `active = false`
for the verified membership.
