ALTER TYPE "StageAction" ADD VALUE 'ASSIGN';

BEGIN;
ALTER TABLE "Staff" ADD COLUMN "canManageRoutes" boolean NOT NULL DEFAULT false;
CREATE TABLE "RoutePresetVersion" (
  "shopId" text NOT NULL, "presetId" uuid NOT NULL, version integer NOT NULL CHECK (version > 0),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  "departmentIds" text[] NOT NULL CHECK (cardinality("departmentIds") BETWEEN 1 AND 100),
  "actorId" text NOT NULL, "commandKey" uuid NOT NULL, "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("shopId","presetId",version), UNIQUE ("actorId","commandKey"),
  FOREIGN KEY ("shopId","actorId") REFERENCES "Staff" ("shopId",id) ON UPDATE CASCADE
);
CREATE TABLE "OrderRoute" (
  "shopId" text NOT NULL, "orderId" text NOT NULL, revision integer NOT NULL CHECK (revision > 0),
  "presetId" uuid NOT NULL, "presetVersion" integer NOT NULL,
  "visitIds" text[] NOT NULL CHECK (cardinality("visitIds") BETWEEN 1 AND 100),
  "eventId" text NOT NULL UNIQUE REFERENCES "StageEvent"(id) ON UPDATE CASCADE,
  PRIMARY KEY ("orderId",revision),
  FOREIGN KEY ("shopId","orderId") REFERENCES "RepairOrder" ("shopId",id) ON UPDATE CASCADE,
  FOREIGN KEY ("shopId","presetId","presetVersion") REFERENCES "RoutePresetVersion" ("shopId","presetId",version) ON UPDATE CASCADE
);

CREATE OR REPLACE FUNCTION public.enqueue_assignment(event_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public."StageEvent" WHERE id = event_id AND action IN ('COMPLETE','ASSIGN') AND "resultVisitId" IS NOT NULL) THEN
    PERFORM graphile_worker.add_job('publish_assignment', json_build_object('eventId', event_id),
      job_key := 'assignment:' || event_id);
  END IF;
END;
$$;
COMMIT;
