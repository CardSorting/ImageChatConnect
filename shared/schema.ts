import { pgTable, text, serial, integer, boolean, timestamp, jsonb, index, uniqueIndex, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: text("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: text("id").primaryKey().notNull(),
  email: text("email").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  parentId: integer("parent_id"),
  path: text("path").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  slugIdx: index("categories_slug_idx").on(table.slug),
  parentIdIdx: index("categories_parent_id_idx").on(table.parentId),
  pathIdx: index("categories_path_idx").on(table.path),
}));

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  image: text("image").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  slugIdx: index("products_slug_idx").on(table.slug),
  categoryIdIdx: index("products_category_id_idx").on(table.categoryId),
  nameIdx: index("products_name_idx").on(table.name),
}));

export const chatSessions = pgTable("chat_sessions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").references(() => users.id),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("chat_sessions_user_id_idx").on(table.userId),
  createdAtIdx: index("chat_sessions_created_at_idx").on(table.createdAt),
}));

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => chatSessions.id),
  type: text("type", { enum: ["text", "image", "processing"] }).notNull(),
  content: text("content").notNull(),
  sender: text("sender", { enum: ["user", "ai"] }).notNull(),
  metadata: jsonb("metadata"), // For storing image URLs, processing status, etc.
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  sessionIdIdx: index("messages_session_id_idx").on(table.sessionId),
  createdAtIdx: index("messages_created_at_idx").on(table.createdAt),
  sessionCreatedIdx: index("messages_session_created_idx").on(table.sessionId, table.createdAt),
  typeIdx: index("messages_type_idx").on(table.type),
  senderIdx: index("messages_sender_idx").on(table.sender),
}));

export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").references(() => messages.id),
  originalUrl: text("original_url"),
  editedUrl: text("edited_url"),
  prompt: text("prompt"),
  falRequestId: text("fal_request_id"),
  status: text("status", { enum: ["uploading", "processing", "completed", "error"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  messageIdIdx: index("images_message_id_idx").on(table.messageId),
  statusIdx: index("images_status_idx").on(table.status),
  falRequestIdIdx: index("images_fal_request_id_idx").on(table.falRequestId),
  createdAtIdx: index("images_created_at_idx").on(table.createdAt),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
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

export const insertCategorySchema = createInsertSchema(categories).pick({
  name: true,
  slug: true,
  parentId: true,
  path: true,
});

export const insertProductSchema = createInsertSchema(products).pick({
  name: true,
  slug: true,
  categoryId: true,
  image: true,
  price: true,
  description: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertChatSession = z.infer<typeof insertChatSessionSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertImage = z.infer<typeof insertImageSchema>;
export type Image = typeof images.$inferSelect;

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
