import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => chatSessions.id),
  type: text("type", { enum: ["text", "image", "processing"] }).notNull(),
  content: text("content").notNull(),
  sender: text("sender", { enum: ["user", "ai"] }).notNull(),
  metadata: jsonb("metadata"), // For storing image URLs, processing status, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => messages.id),
  originalUrl: text("original_url"),
  editedUrl: text("edited_url"),
  prompt: text("prompt"),
  falRequestId: text("fal_request_id"),
  status: text("status", { enum: ["uploading", "processing", "completed", "error"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertChatSessionSchema = createInsertSchema(chatSessions).pick({
  userId: true,
  title: true,
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  sessionId: true,
  type: true,
  content: true,
  sender: true,
  metadata: true,
});

export const insertImageSchema = createInsertSchema(images).pick({
  messageId: true,
  originalUrl: true,
  editedUrl: true,
  prompt: true,
  falRequestId: true,
  status: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertImage = z.infer<typeof insertImageSchema>;
export type Image = typeof images.$inferSelect;
