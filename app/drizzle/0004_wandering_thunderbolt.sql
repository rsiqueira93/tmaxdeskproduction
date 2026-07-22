CREATE TABLE "slas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid,
	"prio" text NOT NULL,
	"first_response_time" integer NOT NULL,
	"resolution_time" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "first_response_deadline" timestamp;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "resolution_deadline" timestamp;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "first_replied_at" timestamp;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_first_response_status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_resolution_status" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_paused" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_paused_at" timestamp;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_first_response_alert_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "sla_resolution_alert_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "slas" ADD CONSTRAINT "slas_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "slas_company_prio_idx" ON "slas" USING btree ("company_id","prio");