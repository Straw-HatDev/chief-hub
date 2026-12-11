import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const sundayUpdates = pgTable("sunday_updates", {
  id: serial("id").primaryKey(),
  brother: text("brother").notNull(), // 'Luke' | 'Dylan'
  sundayDate: text("sunday_date").notNull(), // YYYY-MM-DD
  amountPence: integer("amount_pence").notNull(),
  note: text("note").notNull(),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export type SundayUpdateRow = typeof sundayUpdates.$inferSelect;
export type NewSundayUpdateRow = typeof sundayUpdates.$inferInsert;
