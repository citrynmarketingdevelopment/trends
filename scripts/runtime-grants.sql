-- Run as the migration owner after both Prisma and Graphile migrations.
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO :"web_role", :"worker_role";
GRANT SELECT ON "Staff","Membership","StaffSession","TrialCode","Department","RepairOrder",
  "StageVisit","StageEvent","AssignmentNotice" TO :"web_role";
GRANT INSERT ON "StaffSession","StageEvent","AssignmentNotice" TO :"web_role";
GRANT INSERT (id,"shopId",name,locale,"canIntake") ON "Staff" TO :"web_role";
GRANT INSERT ON "Membership","RepairOrder","StaffEnrollment","IntakeRecord" TO :"web_role";
GRANT SELECT ON "StaffEnrollment","IntakeRecord" TO :"web_role";
GRANT EXECUTE ON FUNCTION enqueue_tracker_invite(text) TO :"web_role";
GRANT SELECT ON "TrackerInvite" TO :"web_role", :"worker_role";
GRANT UPDATE ("sentAt","suppressedAt","tokenDigest","attemptedAt","refusedAt","providerId") ON "TrackerInvite" TO :"worker_role";
GRANT EXECUTE ON FUNCTION tracker_invite_recipient(text) TO :"worker_role";
GRANT UPDATE ("phoneVerifiedAt","emailVerifiedAt") ON "StaffEnrollment" TO :"web_role";
GRANT SELECT, INSERT ON "StaffSignInChallenge" TO :"web_role";
GRANT UPDATE (attempts,"usedAt","providerId") ON "StaffSignInChallenge" TO :"web_role";
GRANT UPDATE ("setupDigest") ON "StaffSignInChallenge" TO :"web_role";
GRANT SELECT ON "CustomerAccount","CustomerChallenge","CustomerSession" TO :"web_role";
GRANT INSERT ON "CustomerChallenge","CustomerSession" TO :"web_role";
GRANT UPDATE (attempts,"usedAt","providerId") ON "CustomerChallenge" TO :"web_role";
GRANT UPDATE ("revokedAt") ON "CustomerSession" TO :"web_role";
GRANT SELECT, INSERT ON "StaffPhoneRecovery" TO :"web_role";
GRANT UPDATE ("supersededAt","completedAt") ON "StaffPhoneRecovery" TO :"web_role";
GRANT EXECUTE ON FUNCTION replace_verified_staff_phone(uuid,text) TO :"web_role";
GRANT SELECT, INSERT ON "StaffPassword" TO :"web_role";
GRANT UPDATE (hash,failures,"windowStart") ON "StaffPassword" TO :"web_role";
GRANT UPDATE ("usedAt") ON "TrialCode" TO :"web_role";
GRANT UPDATE ("revokedAt") ON "StaffSession" TO :"web_role";
GRANT UPDATE (locale) ON "Staff" TO :"web_role";
GRANT UPDATE (version,lifecycle) ON "RepairOrder" TO :"web_role";
GRANT SELECT, INSERT ON "RoutePresetVersion","OrderRoute" TO :"web_role";
GRANT INSERT ON "StageVisit" TO :"web_role";
GRANT UPDATE (state,"enteredAt","startedAt","completedAt") ON "StageVisit" TO :"web_role";
GRANT EXECUTE ON FUNCTION lock_stage_membership(text,text), enqueue_assignment(text) TO :"web_role";

GRANT SELECT ON "StageEvent","StageVisit","Membership","Staff","AssignmentNotice" TO :"worker_role";
GRANT UPDATE ("publishedAt","suppressedAt") ON "AssignmentNotice" TO :"worker_role";
GRANT EXECUTE ON FUNCTION lock_assignment_order(text) TO :"worker_role";
GRANT USAGE ON SCHEMA graphile_worker TO :"worker_role";
GRANT SELECT ON graphile_worker.migrations TO :"worker_role";
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA graphile_worker TO :"worker_role";
GRANT SELECT, INSERT, UPDATE, DELETE ON graphile_worker._private_jobs,
  graphile_worker._private_job_queues, graphile_worker._private_tasks,
  graphile_worker._private_known_crontabs TO :"worker_role";
DROP POLICY IF EXISTS trends_runner ON graphile_worker._private_jobs;
CREATE POLICY trends_runner ON graphile_worker._private_jobs TO :"worker_role" USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS trends_runner ON graphile_worker._private_tasks;
CREATE POLICY trends_runner ON graphile_worker._private_tasks TO :"worker_role" USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS trends_runner ON graphile_worker._private_job_queues;
CREATE POLICY trends_runner ON graphile_worker._private_job_queues TO :"worker_role" USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS trends_runner ON graphile_worker._private_known_crontabs;
CREATE POLICY trends_runner ON graphile_worker._private_known_crontabs TO :"worker_role" USING (true) WITH CHECK (true);
COMMIT;
