-- Seed through the old schema so new-client defaults cannot influence this rehearsal.
INSERT INTO "Shop" VALUES ('upgrade-shop','Synthetic migration rehearsal');
INSERT INTO "Staff"(id,"shopId",name) VALUES
  ('upgrade-ava','upgrade-shop','Ava'),('upgrade-luz','upgrade-shop','Luz');
INSERT INTO "Department"(id,"shopId","nameEn","nameEs") VALUES
  ('upgrade-paint','upgrade-shop','Paint','Pintura'),('upgrade-detail','upgrade-shop','Detail','Detallado');
INSERT INTO "Membership" VALUES
  ('upgrade-shop','upgrade-ava','upgrade-paint'),('upgrade-shop','upgrade-luz','upgrade-detail');
INSERT INTO "RepairOrder"(id,"shopId",number,vehicle,lifecycle,version) VALUES
  ('upgrade-active','upgrade-shop',11,'Sedan','IN_PRODUCTION',1),
  ('upgrade-queued','upgrade-shop',12,'Pickup','IN_PRODUCTION',2),
  ('upgrade-held','upgrade-shop',13,'Van','IN_PRODUCTION',2),
  ('upgrade-review','upgrade-shop',14,'SUV','AWAITING_FINAL_RELEASE',2),
  ('upgrade-intake','upgrade-shop',15,'Coupe','AWAITING_WORKFLOW',0);
INSERT INTO "StageVisit"(id,"shopId","orderId","departmentId",position,state,"enteredAt","startedAt","completedAt") VALUES
  ('active-p','upgrade-shop','upgrade-active','upgrade-paint',1,'IN_PROGRESS',now(),now(),NULL),
  ('active-d','upgrade-shop','upgrade-active','upgrade-detail',2,'UPCOMING',NULL,NULL,NULL),
  ('queued-p','upgrade-shop','upgrade-queued','upgrade-paint',1,'COMPLETED',now(),now(),now()),
  ('queued-d','upgrade-shop','upgrade-queued','upgrade-detail',2,'QUEUED',now(),NULL,NULL),
  ('held-p','upgrade-shop','upgrade-held','upgrade-paint',1,'ON_HOLD',now(),now(),NULL),
  ('review-p','upgrade-shop','upgrade-review','upgrade-paint',1,'COMPLETED',now(),now(),now());
INSERT INTO "StageEvent"(id,"orderId","visitId","actorId","commandKey",action,"expectedVersion","officeClear","resultVersion","resultVisitId","resultLifecycle")
SELECT v.id || '-start',v."orderId",v.id,'upgrade-ava',gen_random_uuid(),'START',0,false,1,v.id,'IN_PRODUCTION'
FROM "StageVisit" v WHERE v."shopId"='upgrade-shop' AND v."startedAt" IS NOT NULL;
INSERT INTO "StageEvent"(id,"orderId","visitId","actorId","commandKey",action,"expectedVersion","officeClear","resultVersion","resultVisitId","resultLifecycle") VALUES
  ('queued-complete','upgrade-queued','queued-p','upgrade-ava',gen_random_uuid(),'COMPLETE',1,false,2,'queued-d','IN_PRODUCTION'),
  ('review-complete','upgrade-review','review-p','upgrade-ava',gen_random_uuid(),'COMPLETE',1,false,2,NULL,'AWAITING_FINAL_RELEASE');
