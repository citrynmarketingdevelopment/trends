BEGIN;
ALTER TABLE public."RepairOrder" ADD COLUMN vin text;

-- A row lock ordinarily requires UPDATE privilege. Expose only the two locks needed.
CREATE FUNCTION public.lock_stage_membership(employee text, dept text) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public."Membership"
    WHERE "staffId" = employee AND "departmentId" = dept FOR SHARE);
$$;
CREATE FUNCTION public.lock_assignment_order(event_id text) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public."RepairOrder" o
    JOIN public."StageEvent" e ON e."orderId" = o.id WHERE e.id = event_id FOR SHARE OF o);
$$;
CREATE FUNCTION public.enqueue_assignment(event_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public."StageEvent" WHERE id = event_id AND action = 'COMPLETE' AND "resultVisitId" IS NOT NULL) THEN
    PERFORM graphile_worker.add_job('publish_assignment', json_build_object('eventId', event_id),
      job_key := 'assignment:' || event_id);
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.lock_stage_membership(text,text), public.lock_assignment_order(text),
  public.enqueue_assignment(text) FROM PUBLIC;
COMMIT;
