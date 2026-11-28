import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const matches = sqliteTable("matches", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  mode: integer("mode").notNull(),
  players: text("players").notNull(),
  seatsKnown: integer("seats_known", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at").notNull(),
});

export const availabilityResponses = sqliteTable("availability_responses", {
  tokenHash: text("token_hash").primaryKey(),
  week: text("week").notNull(),
  nickname: text("nickname").notNull(),
  days: text("days").notNull(),
  notes: text("notes").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});
