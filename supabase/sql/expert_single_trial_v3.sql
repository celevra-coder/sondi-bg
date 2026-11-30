BEGIN;

ALTER TABLE public.expert_wallets
ALTER COLUMN free_analyses_remaining SET DEFAULT 1;

DO $migration$
DECLARE
    fn record;
    original_definition text;
    updated_definition text;
    verified_count integer := 0;
    pattern text :=
        '(insert[[:space:]]+into[[:space:]]+public\.expert_wallets[[:space:]]*\([[:space:]]*user_id[[:space:]]*,[[:space:]]*free_analyses_remaining[[:space:]]*\)[[:space:]]*values[[:space:]]*\([[:space:]]*(new\.id|p_user_id)[[:space:]]*,[[:space:]]*)2([[:space:]]*\))';
BEGIN
    FOR fn IN
        SELECT p.oid, p.proname
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.proname IN (
              'handle_new_sondi_expert_wallet',
              'create_sondi_expert_analysis',
              'credit_expert_balance_from_stripe'
          )
    LOOP
        original_definition := pg_get_functiondef(fn.oid);

        updated_definition := regexp_replace(
            original_definition,
            pattern,
            '\11\3',
            'gi'
        );

        IF original_definition <> updated_definition THEN
            EXECUTE updated_definition;
        END IF;

        IF updated_definition !~* replace(
            pattern, '*)2(', '*)1('
        ) THEN
            RAISE EXCEPTION
                'Trial initialization not verified: %',
                fn.proname;
        END IF;

        verified_count := verified_count + 1;
    END LOOP;

    IF verified_count <> 3 THEN
        RAISE EXCEPTION 'Expected 3 wallet functions';
    END IF;
END;
$migration$;

COMMIT;
