ALTER TABLE "jobs" ADD COLUMN "main_job_id" integer;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_main_job_id_jobs_id_fk" FOREIGN KEY ("main_job_id") REFERENCES "public"."jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jobs_company_id" ON "jobs" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "jobs_main_job_id" ON "jobs" USING btree ("main_job_id");