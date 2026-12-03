BEGIN;
ALTER TABLE "IntakeRecord"
  ADD COLUMN "smsGranted" boolean, ADD COLUMN "smsRespondent" text,
  ADD COLUMN "smsScriptLanguage" text, ADD COLUMN "smsScriptVersion" text, ADD COLUMN "smsScriptText" text,
  ADD CONSTRAINT intake_sms_evidence CHECK (
    (num_nonnulls("smsGranted","smsRespondent","smsScriptLanguage","smsScriptVersion","smsScriptText")=0)
    OR (num_nonnulls("smsGranted","smsRespondent","smsScriptLanguage","smsScriptVersion","smsScriptText")=5
      AND "smsScriptLanguage" IN ('en','es') AND length(trim("smsRespondent"))>0));
CREATE TABLE "SmsSuppression" (phone text PRIMARY KEY, "createdAt" timestamptz(3) NOT NULL DEFAULT now());
CREATE TABLE "TrackerInvite" (
  "orderId" text PRIMARY KEY REFERENCES "IntakeRecord"("orderId") ON DELETE CASCADE ON UPDATE CASCADE,
  "expiresAt" timestamptz(3) NOT NULL, "sentAt" timestamptz(3), "suppressedAt" timestamptz(3), "tokenDigest" text UNIQUE
);
CREATE FUNCTION public.enqueue_tracker_invite(order_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  INSERT INTO public."TrackerInvite" ("orderId","expiresAt")
  SELECT i."orderId", now()+interval '7 days' FROM public."IntakeRecord" i
  WHERE i."orderId"=order_id AND i."smsGranted" IS TRUE
    AND NOT EXISTS (SELECT 1 FROM public."SmsSuppression" s WHERE s.phone=i.phone)
  ON CONFLICT DO NOTHING;
  IF FOUND THEN
    PERFORM graphile_worker.add_job('send_tracker_invite',json_build_object('orderId',order_id),job_key:='tracker-invite:'||order_id);
  END IF;
END $$;
CREATE FUNCTION public.tracker_invite_recipient(order_id text) RETURNS TABLE(phone text, language text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
  SELECT i.phone, COALESCE(i.language,'en') FROM public."IntakeRecord" i
  JOIN public."TrackerInvite" v ON v."orderId"=i."orderId"
  WHERE i."orderId"=order_id AND i."smsGranted" IS TRUE AND v."expiresAt">now()
    AND v."suppressedAt" IS NULL AND v."sentAt" IS NULL
    AND NOT EXISTS (SELECT 1 FROM public."SmsSuppression" s WHERE s.phone=i.phone);
$$;
REVOKE ALL ON FUNCTION public.enqueue_tracker_invite(text),public.tracker_invite_recipient(text) FROM PUBLIC;
COMMIT;
