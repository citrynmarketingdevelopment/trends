BEGIN;
CREATE TABLE "CustomerAccount" (
  id uuid PRIMARY KEY, "verifiedPhone" text UNIQUE, "phoneVerifiedAt" timestamptz(3),
  "verifiedEmail" text UNIQUE, "emailVerifiedAt" timestamptz(3),
  enabled boolean NOT NULL DEFAULT true, "bindingVersion" integer NOT NULL DEFAULT 1,
  CHECK (("verifiedPhone" IS NULL) = ("phoneVerifiedAt" IS NULL)),
  CHECK (("verifiedEmail" IS NULL) = ("emailVerifiedAt" IS NULL)),
  CHECK ("verifiedPhone" ~ '^[+][1-9][0-9]{7,14}$'),
  CHECK ("verifiedEmail" = lower(trim("verifiedEmail")) AND length("verifiedEmail") BETWEEN 3 AND 254)
);
CREATE FUNCTION customer_binding_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW."bindingVersion" := OLD."bindingVersion" + 1;
  RETURN NEW;
END $$;
CREATE TRIGGER customer_binding_changed BEFORE UPDATE ON "CustomerAccount"
  FOR EACH ROW WHEN ((OLD.enabled, OLD."verifiedPhone", OLD."phoneVerifiedAt", OLD."verifiedEmail", OLD."emailVerifiedAt")
    IS DISTINCT FROM (NEW.enabled, NEW."verifiedPhone", NEW."phoneVerifiedAt", NEW."verifiedEmail", NEW."emailVerifiedAt"))
  EXECUTE FUNCTION customer_binding_changed();
CREATE TABLE "CustomerChallenge" (
  id uuid PRIMARY KEY, "accountId" uuid NOT NULL REFERENCES "CustomerAccount"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "bindingVersion" integer NOT NULL, channel text NOT NULL CHECK (channel IN ('phone','email')),
  "codeDigest" text NOT NULL, "providerId" text, attempts integer NOT NULL DEFAULT 0,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(), "expiresAt" timestamptz(3) NOT NULL, "usedAt" timestamptz(3)
);
CREATE INDEX "CustomerChallenge_accountId_createdAt_idx" ON "CustomerChallenge" ("accountId","createdAt");
CREATE TABLE "CustomerSession" (
  digest text PRIMARY KEY, "accountId" uuid NOT NULL REFERENCES "CustomerAccount"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "bindingVersion" integer NOT NULL, channel text NOT NULL CHECK (channel IN ('phone','email')),
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(), "expiresAt" timestamptz(3) NOT NULL, "revokedAt" timestamptz(3)
);
CREATE INDEX "CustomerSession_accountId_idx" ON "CustomerSession" ("accountId");
COMMIT;
