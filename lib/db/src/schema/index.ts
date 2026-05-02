import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"),
  packageId: integer("package_id"),
  apiKey: text("api_key").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serversTable = pgTable("servers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  serverName: text("server_name").notNull(),
  domain: text("domain"),
  mainFile: text("main_file"),
  status: text("status").notNull().default("pending"),
  runCommand: text("run_command"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const serverFilesTable = pgTable("server_files", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  serverId: integer("server_id").notNull().references(() => serversTable.id),
  filename: text("filename").notNull(),
  filepath: text("filepath").notNull(),
  filetype: text("filetype"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const serverLogsTable = pgTable("server_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  serverId: integer("server_id").notNull().references(() => serversTable.id),
  action: text("action").notNull(),
  output: text("output").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export const insertServerSchema = createInsertSchema(serversTable).omit({ id: true, createdAt: true });

export type User = typeof usersTable.$inferSelect;
export type Server = typeof serversTable.$inferSelect;
export type ServerFile = typeof serverFilesTable.$inferSelect;
export type ServerLog = typeof serverLogsTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertServer = z.infer<typeof insertServerSchema>;
