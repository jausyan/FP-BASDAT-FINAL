-- Fix type mismatch between orders.user_id and users.id safely.
-- Run this in Supabase SQL Editor.

BEGIN;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;

-- If orders.user_id is text/varchar, convert to UUID.
-- Rows that cannot be cast are set to NULL to avoid migration failure.
ALTER TABLE orders
ALTER COLUMN user_id TYPE UUID
USING (
  CASE
    WHEN user_id IS NULL THEN NULL
    WHEN user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN user_id::text::uuid
    ELSE NULL
  END
);

-- Keep users.id as UUID (as defined in databse.sql).
ALTER TABLE users
ALTER COLUMN id TYPE UUID
USING id::uuid;

ALTER TABLE orders
ADD CONSTRAINT orders_user_id_fkey
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

COMMIT;

