/*
  Payout, forfeit and refund rules, matching the Terms of Service.

  1. Mandatory tasks. 20260421000000 disqualified players with incomplete
     mandatory tasks before choosing a winner. 20260506000002 rewrote the
     function without that step, and 20260518000010 carried the omission
     forward. This puts the step back.

  2. Paid buy-ins. Only players with payment_status = 'paid' can win.

  3. Nobody qualifies. If every player is disqualified, dropped out or unpaid,
     every paid buy-in is refunded, including those of players who dropped out,
     so Tournacent never keeps any of the pool.

  4. Dropping out. A player who drops out forfeits their buy-in: it stays in the
     prize pool. This replaces the refund added in 20260422000006.

  5. Real refunds. Refund rows used to be inserted as 'verified' although no
     money was sent. They are now 'pending' until the payout-winner edge
     function refunds the card through Stripe and records stripe_refund_id.
*/

ALTER TABLE transactions ADD COLUMN IF NOT EXISTS stripe_refund_id text;

-- ── Queue a refund for every paid buy-in in a challenge ─────────────────────

CREATE OR REPLACE FUNCTION queue_buyin_refunds(p_challenge_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  -- Only rows flipped from 'paid' get a refund, so running this twice is safe
  WITH refunded AS (
    UPDATE challenge_participants
    SET payment_status = 'refunded'
    WHERE challenge_id   = p_challenge_id
      AND payment_status = 'paid'
    RETURNING user_id
  )
  INSERT INTO transactions (user_id, challenge_id, amount, transaction_type, status)
  SELECT r.user_id, c.id, c.buy_in_amount, 'refund', 'pending'
  FROM refunded r
  JOIN challenges c ON c.id = p_challenge_id;
$$;

REVOKE EXECUTE ON FUNCTION queue_buyin_refunds(uuid) FROM PUBLIC, anon, authenticated;

-- ── Complete ended challenges ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION process_completed_challenges()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  c            RECORD;
  top_points   integer;
  winner_count integer;
BEGIN
  FOR c IN
    SELECT id, prize_pool
    FROM challenges
    WHERE status = 'active'
      AND end_date IS NOT NULL
      AND end_date < now()
  LOOP
    -- Step 1: disqualify players missing any mandatory task
    UPDATE challenge_participants cp
    SET is_disqualified         = true,
        disqualification_reason = 'Failed to complete all mandatory tasks'
    WHERE cp.challenge_id    = c.id
      AND cp.is_disqualified = false
      AND cp.dropped_out_at  IS NULL
      AND EXISTS (
        SELECT 1
        FROM tasks t
        WHERE t.challenge_id = c.id
          AND t.is_mandatory = true
          AND NOT EXISTS (
            SELECT 1
            FROM task_completions tc
            WHERE tc.task_id = t.id
              AND tc.user_id = cp.user_id
          )
      );

    -- Step 2: split the pool between the top scorers who are still eligible
    IF c.prize_pool > 0 THEN
      SELECT MAX(points) INTO top_points
      FROM challenge_participants
      WHERE challenge_id    = c.id
        AND is_disqualified = false
        AND dropped_out_at  IS NULL
        AND payment_status  = 'paid';

      IF top_points IS NOT NULL THEN
        SELECT COUNT(*) INTO winner_count
        FROM challenge_participants
        WHERE challenge_id    = c.id
          AND points          = top_points
          AND is_disqualified = false
          AND dropped_out_at  IS NULL
          AND payment_status  = 'paid';

        INSERT INTO transactions (user_id, challenge_id, amount, transaction_type, status)
        SELECT user_id, c.id, c.prize_pool / winner_count, 'payout', 'pending'
        FROM challenge_participants
        WHERE challenge_id    = c.id
          AND points          = top_points
          AND is_disqualified = false
          AND dropped_out_at  IS NULL
          AND payment_status  = 'paid';
      ELSE
        -- Nobody qualified: everyone who paid gets their buy-in back
        PERFORM queue_buyin_refunds(c.id);
      END IF;
    END IF;

    -- Marking the challenge completed fires the Database Webhook
    -- "trigger-payout-on-challenge-complete", which calls payout-winner.
    UPDATE challenges SET status = 'completed' WHERE id = c.id;
  END LOOP;
END;
$function$;

-- ── Cancel challenges with too few buy-ins at the deadline ──────────────────

CREATE OR REPLACE FUNCTION enforce_buyin_deadline()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c          RECORD;
  paid_count integer;
BEGIN
  FOR c IN
    SELECT id
    FROM challenges
    WHERE status = 'active'
      AND buyin_deadline IS NOT NULL
      AND buyin_deadline < now()
  LOOP
    -- Players who paid and then dropped out still count. Their buy-in is in the
    -- pool, and this check keeps running after the deadline, so leaving them out
    -- would cancel a 3-player challenge as soon as one player quit.
    SELECT COUNT(*) INTO paid_count
    FROM challenge_participants
    WHERE challenge_id   = c.id
      AND payment_status = 'paid';

    IF paid_count < 3 THEN
      PERFORM queue_buyin_refunds(c.id);

      UPDATE challenges
      SET status = 'cancelled', prize_pool = 0
      WHERE id = c.id;
    END IF;
  END LOOP;
END;
$$;

-- ── Drop out ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION drop_out_of_challenge(p_challenge_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id    uuid := auth.uid();
  v_is_group   boolean;
  v_other_left boolean;
  v_has_buyins boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  -- Lock the challenge so two players leaving at once can't miss each other
  SELECT challenge_type = 'group'
  INTO   v_is_group
  FROM   challenges
  WHERE  id = p_challenge_id
  FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1
    FROM   challenge_participants
    WHERE  challenge_id   = p_challenge_id
      AND  user_id        = v_user_id
      AND  dropped_out_at IS NULL
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error',   'You are not an active participant in this challenge'
    );
  END IF;

  SELECT
    COALESCE(bool_or(user_id <> v_user_id AND dropped_out_at IS NULL), false),
    COALESCE(bool_or(payment_status = 'paid'), false) AND v_is_group
  INTO   v_other_left, v_has_buyins
  FROM   challenge_participants
  WHERE  challenge_id = p_challenge_id;

  -- Last one out with no money involved: remove the challenge
  IF NOT v_other_left AND NOT v_has_buyins THEN
    DELETE FROM task_completions       WHERE challenge_id = p_challenge_id;
    DELETE FROM tasks                  WHERE challenge_id = p_challenge_id;
    DELETE FROM transactions           WHERE challenge_id = p_challenge_id;
    DELETE FROM challenge_participants WHERE challenge_id = p_challenge_id;
    DELETE FROM challenges             WHERE id           = p_challenge_id;

    RETURN jsonb_build_object('success', true, 'action', 'deleted');
  END IF;

  -- The buy-in stays in the prize pool, so prize_pool and payment_status are
  -- left alone
  UPDATE challenge_participants
  SET    dropped_out_at = now()
  WHERE  challenge_id = p_challenge_id
    AND  user_id      = v_user_id;

  -- Nobody left to win: end it now, and process_completed_challenges refunds
  -- everyone on its next run
  IF NOT v_other_left THEN
    UPDATE challenges
    SET    end_date = now()
    WHERE  id     = p_challenge_id
      AND  status = 'active';
  END IF;

  RETURN jsonb_build_object('success', true, 'action', 'dropped_out', 'refunded', false);
END;
$$;

REVOKE EXECUTE ON FUNCTION drop_out_of_challenge(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION drop_out_of_challenge(uuid) TO authenticated;
