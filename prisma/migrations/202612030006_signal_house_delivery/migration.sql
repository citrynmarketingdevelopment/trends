ALTER TABLE "TrackerInvite" ADD COLUMN "attemptedAt" timestamptz(3),
  ADD COLUMN "providerId" text, ADD COLUMN "refusedAt" timestamptz(3);
