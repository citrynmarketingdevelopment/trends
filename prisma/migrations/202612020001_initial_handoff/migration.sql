-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Lifecycle" AS ENUM ('AWAITING_WORKFLOW', 'IN_PRODUCTION', 'AWAITING_FINAL_RELEASE', 'READY_FOR_PICKUP', 'DELIVERED');

-- CreateEnum
CREATE TYPE "VisitState" AS ENUM ('UPCOMING', 'QUEUED', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StageAction" AS ENUM ('START', 'COMPLETE');

-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Staff" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "enabled" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffSession" (
    "digest" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMPTZ(3),

    CONSTRAINT "StaffSession_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "TrialCode" (
    "digest" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TrialCode_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameEs" TEXT NOT NULL,
    "requiresPartsCheck" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "shopId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("staffId","departmentId")
);

-- CreateTable
CREATE TABLE "RepairOrder" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "vehicle" TEXT NOT NULL,
    "lifecycle" "Lifecycle" NOT NULL DEFAULT 'AWAITING_WORKFLOW',
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RepairOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StageVisit" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "state" "VisitState" NOT NULL DEFAULT 'UPCOMING',
    "enteredAt" TIMESTAMPTZ(3),
    "startedAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),

    CONSTRAINT "StageVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StageEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "commandKey" UUID NOT NULL,
    "action" "StageAction" NOT NULL,
    "expectedVersion" INTEGER NOT NULL,
    "officeClear" BOOLEAN NOT NULL,
    "resultVersion" INTEGER NOT NULL,
    "resultVisitId" TEXT,
    "resultLifecycle" "Lifecycle" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentNotice" (
    "eventId" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "publishedAt" TIMESTAMPTZ(3),
    "suppressedAt" TIMESTAMPTZ(3),

    CONSTRAINT "AssignmentNotice_pkey" PRIMARY KEY ("eventId","staffId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Staff_shopId_id_key" ON "Staff"("shopId", "id");

-- CreateIndex
CREATE INDEX "StaffSession_staffId_idx" ON "StaffSession"("staffId");

-- CreateIndex
CREATE UNIQUE INDEX "Department_shopId_id_key" ON "Department"("shopId", "id");

-- CreateIndex
CREATE INDEX "Membership_departmentId_idx" ON "Membership"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "RepairOrder_shopId_number_key" ON "RepairOrder"("shopId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "RepairOrder_shopId_id_key" ON "RepairOrder"("shopId", "id");

-- CreateIndex
CREATE INDEX "StageVisit_departmentId_state_idx" ON "StageVisit"("departmentId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "StageVisit_orderId_position_key" ON "StageVisit"("orderId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "StageVisit_orderId_id_key" ON "StageVisit"("orderId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "StageEvent_actorId_commandKey_key" ON "StageEvent"("actorId", "commandKey");

-- CreateIndex
CREATE UNIQUE INDEX "StageEvent_visitId_action_key" ON "StageEvent"("visitId", "action");

-- AddForeignKey
ALTER TABLE "Staff" ADD CONSTRAINT "Staff_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffSession" ADD CONSTRAINT "StaffSession_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrialCode" ADD CONSTRAINT "TrialCode_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_shopId_staffId_fkey" FOREIGN KEY ("shopId", "staffId") REFERENCES "Staff"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_shopId_departmentId_fkey" FOREIGN KEY ("shopId", "departmentId") REFERENCES "Department"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RepairOrder" ADD CONSTRAINT "RepairOrder_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageVisit" ADD CONSTRAINT "StageVisit_shopId_orderId_fkey" FOREIGN KEY ("shopId", "orderId") REFERENCES "RepairOrder"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageVisit" ADD CONSTRAINT "StageVisit_shopId_departmentId_fkey" FOREIGN KEY ("shopId", "departmentId") REFERENCES "Department"("shopId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageEvent" ADD CONSTRAINT "StageEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageEvent" ADD CONSTRAINT "StageEvent_orderId_visitId_fkey" FOREIGN KEY ("orderId", "visitId") REFERENCES "StageVisit"("orderId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StageEvent" ADD CONSTRAINT "StageEvent_orderId_resultVisitId_fkey" FOREIGN KEY ("orderId", "resultVisitId") REFERENCES "StageVisit"("orderId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentNotice" ADD CONSTRAINT "AssignmentNotice_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "StageEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentNotice" ADD CONSTRAINT "AssignmentNotice_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Each route occurrence keeps its identity, including a return to the same department.
CREATE UNIQUE INDEX "StageVisit_one_active_per_order" ON "StageVisit" ("orderId")
WHERE "state" IN ('QUEUED', 'IN_PROGRESS', 'ON_HOLD');

ALTER TABLE "RepairOrder" ADD CONSTRAINT "RepairOrder_nonnegative_version" CHECK ("version" >= 0);
ALTER TABLE "StageVisit" ADD CONSTRAINT "StageVisit_positive_position" CHECK ("position" >= 1);
