ALTER TABLE "agents" ADD COLUMN IF NOT EXISTS "companies_permitted" text;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tickets_status_idx" ON "tickets" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tickets_contact_id_idx" ON "tickets" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tickets_agent_id_idx" ON "tickets" USING btree ("agent_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tickets_created_at_idx" ON "tickets" USING btree ("created_at");