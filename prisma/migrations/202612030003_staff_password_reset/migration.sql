BEGIN;
ALTER TABLE "StaffSignInChallenge" ADD COLUMN "passwordReset" BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "StaffSignInChallenge_password_purpose_check"
  CHECK (NOT ("passwordSetup" AND "passwordReset"));
COMMIT;
