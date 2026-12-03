BEGIN;
ALTER TABLE "StaffEnrollment"
  ADD COLUMN "phoneVerifiedAt" TIMESTAMPTZ(3),
  ADD COLUMN "emailVerifiedAt" TIMESTAMPTZ(3);
CREATE TABLE "StaffSignInChallenge" (
  id UUID PRIMARY KEY,
  "staffId" TEXT NOT NULL REFERENCES "StaffEnrollment"("staffId") ON DELETE CASCADE ON UPDATE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('phone','email')),
  destination TEXT NOT NULL,
  "bindingSession" TEXT,
  "emailDigest" TEXT,
  "providerId" TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "usedAt" TIMESTAMPTZ(3)
);
CREATE INDEX "StaffSignInChallenge_staffId_channel_createdAt_idx"
  ON "StaffSignInChallenge" ("staffId",channel,"createdAt");
-- A corrected enrollment contact must prove ownership again. Existing sessions are revoked.
CREATE FUNCTION reset_staff_contact_verification() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.phone IS DISTINCT FROM OLD.phone THEN NEW."phoneVerifiedAt" := NULL; END IF;
  IF NEW.email IS DISTINCT FROM OLD.email THEN NEW."emailVerifiedAt" := NULL; END IF;
  UPDATE "StaffSession" SET "revokedAt"=now() WHERE "staffId"=OLD."staffId" AND "revokedAt" IS NULL;
  UPDATE "StaffSignInChallenge" SET "usedAt"=now() WHERE "staffId"=OLD."staffId" AND "usedAt" IS NULL;
  RETURN NEW;
END $$;
CREATE TRIGGER reset_staff_contact BEFORE UPDATE OF phone,email ON "StaffEnrollment"
  FOR EACH ROW WHEN (NEW.phone IS DISTINCT FROM OLD.phone OR NEW.email IS DISTINCT FROM OLD.email)
  EXECUTE FUNCTION reset_staff_contact_verification();
COMMIT;
