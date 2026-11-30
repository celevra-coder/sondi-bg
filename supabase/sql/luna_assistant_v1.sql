BEGIN;

CREATE TABLE public.luna_assistant_conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id uuid NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    analysis_id uuid
        REFERENCES public.expert_analyses(id) ON DELETE SET NULL,

    latitude double precision NOT NULL
        CHECK (latitude BETWEEN 40 AND 45),

    longitude double precision NOT NULL
        CHECK (longitude BETWEEN 20 AND 30),

    title text NOT NULL DEFAULT ''
        CHECK (char_length(title) <= 200),

    archived boolean NOT NULL DEFAULT false,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (id, user_id)
);

CREATE INDEX luna_conversations_user_idx
ON public.luna_assistant_conversations
    (user_id, updated_at DESC);


CREATE TABLE public.luna_assistant_turns (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    conversation_id uuid NOT NULL,

    user_id uuid NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    request_id uuid NOT NULL,

    purchase_id uuid
        REFERENCES public.expert_single_purchases(id)
        ON DELETE RESTRICT,

    access_type text NOT NULL
        CHECK (
            access_type IN (
                'single',
                'subscription',
                'admin'
            )
        ),

    question text NOT NULL
        CHECK (
            char_length(trim(question))
            BETWEEN 1 AND 6000
        ),

    answer text,

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'completed',
                'failed'
            )
        ),

    model text,

    input_tokens bigint NOT NULL DEFAULT 0
        CHECK (input_tokens >= 0),

    cached_input_tokens bigint NOT NULL DEFAULT 0
        CHECK (cached_input_tokens >= 0),

    output_tokens bigint NOT NULL DEFAULT 0
        CHECK (output_tokens >= 0),

    model_requests integer NOT NULL DEFAULT 0
        CHECK (model_requests >= 0),

    created_at timestamptz NOT NULL DEFAULT now(),

    reservation_expires_at timestamptz NOT NULL
        DEFAULT (now() + interval '10 minutes'),

    completed_at timestamptz,

    FOREIGN KEY (conversation_id, user_id)
        REFERENCES public.luna_assistant_conversations
            (id, user_id)
        ON DELETE CASCADE,

    UNIQUE (user_id, request_id),

    CHECK (
        (access_type = 'single' AND purchase_id IS NOT NULL)
        OR
        (access_type <> 'single' AND purchase_id IS NULL)
    ),

    CHECK (
        (
            status = 'completed'
            AND answer IS NOT NULL
            AND char_length(trim(answer)) > 0
            AND completed_at IS NOT NULL
        )
        OR
        (
            status <> 'completed'
            AND answer IS NULL
            AND completed_at IS NULL
        )
    ),

    CHECK (cached_input_tokens <= input_tokens)
);

CREATE INDEX luna_turns_conversation_idx
ON public.luna_assistant_turns
    (conversation_id, created_at);

CREATE INDEX luna_turns_purchase_usage_idx
ON public.luna_assistant_turns
    (purchase_id, status, reservation_expires_at)
WHERE purchase_id IS NOT NULL;

CREATE UNIQUE INDEX luna_one_pending_turn_per_user_idx
ON public.luna_assistant_turns (user_id)
WHERE status = 'pending';


ALTER TABLE public.luna_assistant_conversations
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.luna_assistant_turns
    ENABLE ROW LEVEL SECURITY;


REVOKE ALL PRIVILEGES
ON TABLE
    public.luna_assistant_conversations,
    public.luna_assistant_turns
FROM PUBLIC, anon, authenticated, service_role;


GRANT SELECT, INSERT, UPDATE
ON TABLE
    public.luna_assistant_conversations,
    public.luna_assistant_turns
TO service_role;


CREATE OR REPLACE FUNCTION public.luna_single_question_limit()
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO ''
AS $function$
    SELECT 20;
$function$;


CREATE OR REPLACE FUNCTION public.luna_assistant_access(
    p_user_id uuid,
    p_analysis_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_purchase public.expert_single_purchases%ROWTYPE;
    v_used integer;
    v_limit integer;
    v_now timestamptz := clock_timestamp();
BEGIN

    IF p_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'allowed', false,
            'reason', 'authentication_required'
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.admin_users
        WHERE user_id = p_user_id
    ) THEN
        RETURN jsonb_build_object(
            'allowed', true,
            'access_type', 'admin',
            'unlimited', true
        );
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.expert_subscriptions AS s
        JOIN public.expert_time_access AS t
          ON t.stripe_subscription_id =
             s.stripe_subscription_id
         AND t.user_id = s.user_id
        WHERE s.user_id = p_user_id
          AND s.plan IN ('monthly', 'yearly')
          AND s.status = 'active'
          AND s.current_period_start <= v_now
          AND s.current_period_end > v_now
          AND t.starts_at <= v_now
          AND t.expires_at > v_now
    ) THEN
        RETURN jsonb_build_object(
            'allowed', true,
            'access_type', 'subscription',
            'unlimited', true
        );
    END IF;

    SELECT p.*
    INTO v_purchase
    FROM public.expert_single_purchases AS p
    JOIN public.expert_analyses AS a
      ON a.id = p.analysis_id
     AND a.user_id = p.user_id
    WHERE p.user_id = p_user_id
      AND p.analysis_id = p_analysis_id
      AND p.status = 'paid'
      AND p.amount_cents = 200
      AND p.currency = 'eur'
      AND a.payment_type = 'single'
      AND p.latitude = a.latitude
      AND p.longitude = a.longitude
      AND p.stripe_payment_intent_id IS NOT NULL
      AND NOT EXISTS (
          SELECT 1
          FROM public.expert_payment_revocations AS r
          WHERE r.stripe_payment_intent_id =
                p.stripe_payment_intent_id
            AND r.status IN ('refunded', 'disputed')
      );

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'allowed', false,
            'reason', 'paid_access_required'
        );
    END IF;

    v_limit := public.luna_single_question_limit();

    SELECT count(*)::integer
    INTO v_used
    FROM public.luna_assistant_turns
    WHERE purchase_id = v_purchase.id
      AND user_id = p_user_id
      AND (
          status = 'completed'
          OR (
              status = 'pending'
              AND reservation_expires_at > v_now
          )
      );

    RETURN jsonb_build_object(
        'allowed', v_used < v_limit,
        'access_type', 'single',
        'unlimited', false,
        'purchase_id', v_purchase.id,
        'latitude', v_purchase.latitude,
        'longitude', v_purchase.longitude,
        'question_limit', v_limit,
        'questions_used', v_used,
        'questions_remaining',
            greatest(0, v_limit - v_used),
        'reason',
            CASE
                WHEN v_used >= v_limit
                THEN 'question_limit_reached'
                ELSE NULL
            END
    );

END;
$function$;


REVOKE ALL ON FUNCTION
    public.luna_single_question_limit()
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.luna_single_question_limit()
TO service_role;


REVOKE ALL ON FUNCTION
    public.luna_assistant_access(uuid, uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.luna_assistant_access(uuid, uuid)
TO service_role;



-- SONDI_LUNA_ATOMIC_QUOTA_V1

CREATE OR REPLACE FUNCTION public.luna_assistant_reserve_turn(
    p_user_id uuid,
    p_conversation_id uuid,
    p_request_id uuid,
    p_analysis_id uuid,
    p_latitude double precision,
    p_longitude double precision,
    p_question text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_access jsonb;
    v_type text;
    v_purchase_id uuid;
    v_conversation public.luna_assistant_conversations%ROWTYPE;
    v_existing public.luna_assistant_turns%ROWTYPE;
    v_turn_id uuid;
    v_latitude double precision;
    v_longitude double precision;
    v_question text;
    v_now timestamptz;
BEGIN

    IF p_user_id IS NULL
       OR p_conversation_id IS NULL
       OR p_request_id IS NULL
    THEN
        RAISE EXCEPTION 'INVALID_REQUEST_IDENTIFIERS';
    END IF;

    v_question := trim(coalesce(p_question, ''));

    IF char_length(v_question) NOT BETWEEN 1 AND 6000 THEN
        RAISE EXCEPTION 'INVALID_QUESTION';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'sondi_luna_user:' || p_user_id::text,
            0
        )
    );

    v_now := clock_timestamp();

    -- Release abandoned reservations.
    UPDATE public.luna_assistant_turns
    SET status = 'failed'
    WHERE user_id = p_user_id
      AND status = 'pending'
      AND reservation_expires_at <= v_now;

    -- Idempotency: never run the same request twice.
    SELECT *
    INTO v_existing
    FROM public.luna_assistant_turns
    WHERE user_id = p_user_id
      AND request_id = p_request_id;

    IF FOUND THEN

        IF v_existing.conversation_id IS DISTINCT FROM
               p_conversation_id
           OR v_existing.question IS DISTINCT FROM
               v_question
        THEN
            RAISE EXCEPTION 'REQUEST_ID_MISMATCH';
        END IF;

        RETURN jsonb_build_object(
            'reserved', false,
            'duplicate', true,
            'turn_id', v_existing.id,
            'status', v_existing.status,
            'answer', v_existing.answer
        );

    END IF;

    -- Only one active request across all devices.
    IF EXISTS (
        SELECT 1
        FROM public.luna_assistant_turns
        WHERE user_id = p_user_id
          AND status = 'pending'
    ) THEN

        RETURN jsonb_build_object(
            'reserved', false,
            'reason', 'request_in_progress'
        );

    END IF;

    v_access := public.luna_assistant_access(
        p_user_id,
        p_analysis_id
    );

    IF coalesce(
        (v_access->>'allowed')::boolean,
        false
    ) IS NOT TRUE THEN

        RETURN v_access ||
            jsonb_build_object('reserved', false);

    END IF;

    v_type := v_access->>'access_type';

    IF v_type NOT IN (
        'single',
        'subscription',
        'admin'
    ) OR v_type IS NULL THEN
        RAISE EXCEPTION 'INVALID_ACCESS_TYPE';
    END IF;

    IF v_type = 'single' THEN

        v_purchase_id :=
            (v_access->>'purchase_id')::uuid;

        -- Coordinates come from the paid purchase,
        -- never from an untrusted browser request.
        v_latitude :=
            (v_access->>'latitude')::double precision;

        v_longitude :=
            (v_access->>'longitude')::double precision;

    ELSIF p_analysis_id IS NOT NULL THEN

        SELECT latitude, longitude
        INTO v_latitude, v_longitude
        FROM public.expert_analyses
        WHERE id = p_analysis_id
          AND user_id = p_user_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'ANALYSIS_NOT_OWNED';
        END IF;

        IF NOT public.expert_analysis_payment_allowed(
            p_analysis_id,
            p_user_id
        ) THEN
            RAISE EXCEPTION 'ANALYSIS_ACCESS_REVOKED';
        END IF;

    ELSE

        v_latitude := p_latitude;
        v_longitude := p_longitude;

    END IF;

    IF v_latitude IS NULL
       OR v_longitude IS NULL
       OR v_latitude NOT BETWEEN 40 AND 45
       OR v_longitude NOT BETWEEN 20 AND 30
    THEN
        RAISE EXCEPTION 'INVALID_LOCATION';
    END IF;

    SELECT *
    INTO v_conversation
    FROM public.luna_assistant_conversations
    WHERE id = p_conversation_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF FOUND THEN

        IF v_conversation.archived THEN
            RAISE EXCEPTION 'CONVERSATION_ARCHIVED';
        END IF;

        IF v_conversation.analysis_id
               IS DISTINCT FROM p_analysis_id
           OR v_conversation.latitude
               IS DISTINCT FROM v_latitude
           OR v_conversation.longitude
               IS DISTINCT FROM v_longitude
        THEN
            RAISE EXCEPTION 'CONVERSATION_LOCATION_MISMATCH';
        END IF;

    ELSE

        INSERT INTO public.luna_assistant_conversations (
            id,
            user_id,
            analysis_id,
            latitude,
            longitude,
            title
        )
        VALUES (
            p_conversation_id,
            p_user_id,
            p_analysis_id,
            v_latitude,
            v_longitude,
            left(v_question, 100)
        );

    END IF;

    INSERT INTO public.luna_assistant_turns (
        conversation_id,
        user_id,
        request_id,
        purchase_id,
        access_type,
        question,
        status,
        reservation_expires_at
    )
    VALUES (
        p_conversation_id,
        p_user_id,
        p_request_id,
        v_purchase_id,
        v_type,
        v_question,
        'pending',
        v_now + interval '10 minutes'
    )
    RETURNING id INTO v_turn_id;

    UPDATE public.luna_assistant_conversations
    SET updated_at = clock_timestamp()
    WHERE id = p_conversation_id
      AND user_id = p_user_id;

    RETURN public.luna_assistant_access(
        p_user_id,
        p_analysis_id
    ) || jsonb_build_object(
        'reserved', true,
        'duplicate', false,
        'turn_id', v_turn_id,
        'conversation_id', p_conversation_id,
        'access_type', v_type,
        'latitude', v_latitude,
        'longitude', v_longitude
    );

END;
$function$;


CREATE OR REPLACE FUNCTION public.luna_assistant_complete_turn(
    p_user_id uuid,
    p_turn_id uuid,
    p_answer text,
    p_model text,
    p_input_tokens bigint,
    p_cached_input_tokens bigint,
    p_output_tokens bigint,
    p_model_requests integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_turn public.luna_assistant_turns%ROWTYPE;
    v_analysis_id uuid;
    v_access jsonb;
    v_now timestamptz;
    v_entitled boolean := false;
BEGIN

    IF p_user_id IS NULL OR p_turn_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_TURN_IDENTIFIERS';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'sondi_luna_user:' || p_user_id::text,
            0
        )
    );

    v_now := clock_timestamp();

    SELECT *
    INTO v_turn
    FROM public.luna_assistant_turns
    WHERE id = p_turn_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'TURN_NOT_FOUND';
    END IF;

    IF v_turn.status = 'completed' THEN

        RETURN jsonb_build_object(
            'completed', true,
            'duplicate', true,
            'answer', v_turn.answer
        );

    END IF;

    IF v_turn.status <> 'pending'
       OR v_turn.reservation_expires_at <= v_now
    THEN

        UPDATE public.luna_assistant_turns
        SET status = 'failed'
        WHERE id = p_turn_id
          AND user_id = p_user_id
          AND status = 'pending';

        RETURN jsonb_build_object(
            'completed', false,
            'reason', 'reservation_expired'
        );

    END IF;

    IF p_answer IS NULL
       OR char_length(trim(p_answer)) = 0
       OR char_length(p_answer) > 40000
       OR p_model IS NULL
       OR char_length(p_model) NOT BETWEEN 1 AND 150
       OR p_input_tokens IS NULL
       OR p_cached_input_tokens IS NULL
       OR p_output_tokens IS NULL
       OR p_model_requests IS NULL
       OR p_input_tokens < 0
       OR p_cached_input_tokens < 0
       OR p_cached_input_tokens > p_input_tokens
       OR p_output_tokens < 0
       OR p_model_requests < 1
    THEN
        RAISE EXCEPTION 'INVALID_COMPLETION_DATA';
    END IF;

    SELECT analysis_id
    INTO v_analysis_id
    FROM public.luna_assistant_conversations
    WHERE id = v_turn.conversation_id
      AND user_id = p_user_id;

    v_access := public.luna_assistant_access(
        p_user_id,
        v_analysis_id
    );

    -- Recheck rights in case payment was revoked
    -- while the AI request was running.
    IF v_turn.access_type = 'single' THEN

        SELECT EXISTS (
            SELECT 1
            FROM public.expert_single_purchases AS p
            WHERE p.id = v_turn.purchase_id
              AND p.user_id = p_user_id
              AND p.analysis_id = v_analysis_id
              AND p.status = 'paid'
              AND NOT EXISTS (
                  SELECT 1
                  FROM public.expert_payment_revocations AS r
                  WHERE r.stripe_payment_intent_id =
                        p.stripe_payment_intent_id
                    AND r.status IN ('refunded', 'disputed')
              )
        )
        INTO v_entitled;

    ELSIF v_turn.access_type = 'subscription' THEN

        v_entitled :=
            v_access->>'access_type'
                IN ('subscription', 'admin')
            AND coalesce(
                (v_access->>'allowed')::boolean,
                false
            );

    ELSIF v_turn.access_type = 'admin' THEN

        v_entitled :=
            v_access->>'access_type' = 'admin';

    END IF;

    IF v_entitled IS NOT TRUE THEN

        UPDATE public.luna_assistant_turns
        SET status = 'failed'
        WHERE id = p_turn_id
          AND user_id = p_user_id;

        RETURN jsonb_build_object(
            'completed', false,
            'reason', 'access_revoked'
        );

    END IF;

    UPDATE public.luna_assistant_turns
    SET
        status = 'completed',
        answer = trim(p_answer),
        model = p_model,
        input_tokens = p_input_tokens,
        cached_input_tokens = p_cached_input_tokens,
        output_tokens = p_output_tokens,
        model_requests = p_model_requests,
        completed_at = clock_timestamp()
    WHERE id = p_turn_id
      AND user_id = p_user_id
      AND status = 'pending';

    UPDATE public.luna_assistant_conversations
    SET updated_at = clock_timestamp()
    WHERE id = v_turn.conversation_id
      AND user_id = p_user_id;

    RETURN public.luna_assistant_access(
        p_user_id,
        v_analysis_id
    ) || jsonb_build_object(
        'completed', true,
        'duplicate', false,
        'turn_id', p_turn_id,
        'answer', trim(p_answer)
    );

END;
$function$;


CREATE OR REPLACE FUNCTION public.luna_assistant_fail_turn(
    p_user_id uuid,
    p_turn_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN

    IF p_user_id IS NULL OR p_turn_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_TURN_IDENTIFIERS';
    END IF;

    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(
            'sondi_luna_user:' || p_user_id::text,
            0
        )
    );

    UPDATE public.luna_assistant_turns
    SET status = 'failed'
    WHERE id = p_turn_id
      AND user_id = p_user_id
      AND status = 'pending';

    RETURN FOUND;

END;
$function$;


REVOKE ALL ON FUNCTION
    public.luna_assistant_reserve_turn(
        uuid, uuid, uuid, uuid,
        double precision, double precision, text
    )
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.luna_assistant_reserve_turn(
        uuid, uuid, uuid, uuid,
        double precision, double precision, text
    )
TO service_role;


REVOKE ALL ON FUNCTION
    public.luna_assistant_complete_turn(
        uuid, uuid, text, text,
        bigint, bigint, bigint, integer
    )
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.luna_assistant_complete_turn(
        uuid, uuid, text, text,
        bigint, bigint, bigint, integer
    )
TO service_role;


REVOKE ALL ON FUNCTION
    public.luna_assistant_fail_turn(uuid, uuid)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
    public.luna_assistant_fail_turn(uuid, uuid)
TO service_role;

-- SONDI_LUNA_ATOMIC_QUOTA_V1_END

COMMIT;
