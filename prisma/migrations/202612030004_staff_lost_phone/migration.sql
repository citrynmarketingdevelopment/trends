BEGIN;
CREATE TABLE "StaffPhoneRecovery" (
  id UUID PRIMARY KEY, "shopId" TEXT NOT NULL, "staffId" TEXT NOT NULL, "managerId" TEXT NOT NULL,
  "oldPhone" TEXT NOT NULL, "newPhone" TEXT NOT NULL,
  "approvedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "supersededAt" TIMESTAMPTZ(3), "completedAt" TIMESTAMPTZ(3),
  FOREIGN KEY ("shopId","staffId") REFERENCES "StaffEnrollment"("shopId","staffId") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("shopId","managerId") REFERENCES "Staff"("shopId",id) ON UPDATE CASCADE,
  CHECK ("oldPhone" <> "newPhone" AND "managerId" <> "staffId")
);
CREATE UNIQUE INDEX staff_phone_recovery_open ON "StaffPhoneRecovery" ("staffId")
  WHERE "supersededAt" IS NULL AND "completedAt" IS NULL;
CREATE INDEX "StaffPhoneRecovery_newPhone_expiresAt_idx" ON "StaffPhoneRecovery" ("newPhone","expiresAt");
ALTER TABLE "StaffSignInChallenge" ADD COLUMN "recoveryId" UUID REFERENCES "StaffPhoneRecovery"(id) ON DELETE SET NULL ON UPDATE CASCADE;

-- The runtime can change an enrolled phone only through a verified, unexpired recovery.
-- Existing contact-change triggers revoke sessions, clear proofs and remove the old password.
CREATE FUNCTION replace_verified_staff_phone(challenge_id uuid, proof_digest text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
BEGIN
  UPDATE "StaffEnrollment" e SET phone=r."newPhone"
  FROM "StaffPhoneRecovery" r JOIN "StaffSignInChallenge" c ON c."recoveryId"=r.id
  JOIN "Staff" s ON s.id=r."staffId"
  WHERE c.id=challenge_id AND c."setupDigest"=proof_digest AND c."passwordReset" AND c."usedAt" IS NOT NULL
    AND c."expiresAt">clock_timestamp() AND c.destination=r."newPhone" AND c."staffId"=r."staffId"
    AND e."staffId"=r."staffId" AND e.phone=r."oldPhone" AND s.enabled
    AND r."supersededAt" IS NULL AND r."completedAt" IS NULL AND r."expiresAt">clock_timestamp()
    AND NOT EXISTS (SELECT 1 FROM "StaffEnrollment" taken WHERE taken.phone=r."newPhone");
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION replace_verified_staff_phone(uuid,text) FROM PUBLIC;
COMMIT;
