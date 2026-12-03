BEGIN;
-- AlterTable
ALTER TABLE "Staff" ADD COLUMN     "canEnroll" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canIntake" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canApproveDuplicate" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "StaffEnrollment" (
    "staffId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "commandKey" UUID NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffEnrollment_pkey" PRIMARY KEY ("staffId")
);

-- CreateTable
CREATE TABLE "IntakeRecord" (
    "orderId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "language" TEXT,
    "duplicateReason" TEXT,
    "commandKey" UUID NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntakeRecord_pkey" PRIMARY KEY ("orderId")
);

-- CreateIndex
CREATE UNIQUE INDEX "StaffEnrollment_shopId_staffId_key" ON "StaffEnrollment"("shopId", "staffId");

-- CreateIndex
CREATE UNIQUE INDEX "StaffEnrollment_shopId_phone_key" ON "StaffEnrollment"("shopId", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "StaffEnrollment_shopId_email_key" ON "StaffEnrollment"("shopId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "StaffEnrollment_actorId_commandKey_key" ON "StaffEnrollment"("actorId", "commandKey");

-- CreateIndex
CREATE UNIQUE INDEX "IntakeRecord_shopId_orderId_key" ON "IntakeRecord"("shopId", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "IntakeRecord_actorId_commandKey_key" ON "IntakeRecord"("actorId", "commandKey");

-- AddForeignKey
ALTER TABLE "StaffEnrollment" ADD CONSTRAINT "StaffEnrollment_shopId_staffId_fkey" FOREIGN KEY ("shopId", "staffId") REFERENCES "Staff"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffEnrollment" ADD CONSTRAINT "StaffEnrollment_shopId_actorId_fkey" FOREIGN KEY ("shopId", "actorId") REFERENCES "Staff"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntakeRecord" ADD CONSTRAINT "IntakeRecord_shopId_orderId_fkey" FOREIGN KEY ("shopId", "orderId") REFERENCES "RepairOrder"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntakeRecord" ADD CONSTRAINT "IntakeRecord_shopId_actorId_fkey" FOREIGN KEY ("shopId", "actorId") REFERENCES "Staff"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
