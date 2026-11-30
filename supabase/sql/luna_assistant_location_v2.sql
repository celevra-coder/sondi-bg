BEGIN;

ALTER TABLE public.luna_assistant_conversations
    ALTER COLUMN latitude DROP NOT NULL,
    ALTER COLUMN longitude DROP NOT NULL;

ALTER TABLE public.luna_assistant_conversations
    ADD CONSTRAINT luna_conversation_coordinates_pair_v2
    CHECK (
        (
            latitude IS NULL
            AND longitude IS NULL
            AND analysis_id IS NULL
        )
        OR
        (
            latitude IS NOT NULL
            AND longitude IS NOT NULL
            AND latitude BETWEEN 40 AND 45
            AND longitude BETWEEN 20 AND 30
        )
    );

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

    -- SONDI_LUNA_LOCATION_INDEPENDENCE_V2

    IF v_latitude IS NULL AND v_longitude IS NULL THEN

        IF v_type NOT IN ('subscription', 'admin')
           OR p_analysis_id IS NOT NULL
        THEN
            RAISE EXCEPTION 'INVALID_LOCATION';
        END IF;

    ELSIF v_latitude IS NULL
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

COMMIT;