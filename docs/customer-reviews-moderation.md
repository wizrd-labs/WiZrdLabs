# Customer review moderation

Review submissions are private until an authorized project administrator approves them in the Supabase SQL Editor. Replace the placeholder with the review UUID shown in the database; these statements are examples and are not run by the application.

Approve a pending review:

```sql
UPDATE public.customer_reviews
SET status = 'approved'
WHERE id = '<REVIEW_UUID>'::uuid
  AND status = 'pending';
```

Reject a pending review:

```sql
UPDATE public.customer_reviews
SET status = 'rejected'
WHERE id = '<REVIEW_UUID>'::uuid
  AND status = 'pending';
```

The database sets `moderated_at` when the status changes and prevents edits to review content during moderation. Only `approved` reviews are available through the public feed.
