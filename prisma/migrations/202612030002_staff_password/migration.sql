BEGIN;
ALTER TABLE "StaffSignInChallenge" ADD COLUMN "passwordSetup" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "setupDigest" TEXT;
CREATE UNIQUE INDEX "StaffSignInChallenge_setupDigest_key" ON "StaffSignInChallenge" ("setupDigest");
CREATE TABLE "StaffPassword" (
  "staffId" TEXT PRIMARY KEY REFERENCES "StaffEnrollment"("staffId") ON UPDATE CASCADE ON DELETE CASCADE,
  hash TEXT NOT NULL,
  failures INTEGER NOT NULL DEFAULT 0,
  "windowStart" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE FUNCTION invalidate_staff_password() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM "StaffPassword" WHERE "staffId"=OLD."staffId";
  UPDATE "StaffSignInChallenge" SET "setupDigest"=NULL WHERE "staffId"=OLD."staffId" AND "setupDigest" IS NOT NULL;
  RETURN NEW;
END $$;
CREATE TRIGGER invalidate_staff_password BEFORE UPDATE OF phone ON "StaffEnrollment"
  FOR EACH ROW WHEN (NEW.phone IS DISTINCT FROM OLD.phone) EXECUTE FUNCTION invalidate_staff_password();
COMMIT;
