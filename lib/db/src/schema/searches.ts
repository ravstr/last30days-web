import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const searchesTable = pgTable("searches", {
  id: serial("id").primaryKey(),
  topic: text("topic").notNull(),
  status: text("status").notNull().default("pending"), // pending | running | completed | failed
  resultMarkdown: text("result_markdown"),
  shareSlug: text("share_slug"),
  shareEnabled: boolean("share_enabled").notNull().default(false),
  engineLogs: text("engine_logs"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertSearchSchema = createInsertSchema(searchesTable).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});
export type InsertSearch = z.infer<typeof insertSearchSchema>;
export type Search = typeof searchesTable.$inferSelect;
