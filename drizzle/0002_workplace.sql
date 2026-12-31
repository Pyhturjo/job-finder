ALTER TABLE "jobs" ADD COLUMN "workplace" text;--> statement-breakpoint
UPDATE "jobs" SET "workplace" = CASE WHEN "is_remote" THEN 'remote' ELSE 'onsite' END WHERE "is_remote" IS NOT NULL;