-- Applied to production on 2026-11-30.
-- Payment permissions hardening.
-- No customer records modified.
-- Supplement to payment_v2_schema.json.

BEGIN;

REVOKE ALL PRIVILEGES
ON TABLE
    public.expert_wallets,
    public.expert_balance_lots,
    public.expert_ledger
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON TABLE
    public.expert_wallets,
    public.expert_balance_lots,
    public.expert_ledger
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
    public.expert_wallets,
    public.expert_balance_lots,
    public.expert_ledger
TO service_role;

COMMIT;