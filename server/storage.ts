import { users, chatSessions, messages, images, categories, products, type User, type InsertUser, type ChatSession, type InsertChatSession, type Message, type InsertMessage, type Image, type InsertImage, type Category, type InsertCategory, type Product, type InsertProduct } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";
import { cacheManager, CACHE_KEYS, CACHE_TTL } from "./cache";
import { CacheService } from "./cacheService";
import { QueryOptimizer, ConnectionOptimizer } from "./queryOptimizer";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Chat Sessions
  getChatSession(id: number): Promise<ChatSession | undefined>;
  getChatSessionsByUser(userId: number): Promise<ChatSession[]>;
  createChatSession(session: InsertChatSession): Promise<ChatSession>;
  deleteChatSession(id: number): Promise<void>;

  // Messages
  getMessage(id: number): Promise<Message | undefined>;
  getMessagesBySession(sessionId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: number, updates: Partial<Message>): Promise<Message | undefined>;

  // Images
  getImage(id: number): Promise<Image | undefined>;
  getImageByMessageId(messageId: number): Promise<Image | undefined>;
  createImage(image: InsertImage): Promise<Image>;
  updateImage(id: number, updates: Partial<Image>): Promise<Image | undefined>;

  // Categories
  getCategory(id: number): Promise<Category | undefined>;
  getCategoryBySlug(slug: string): Promise<Category | undefined>;
  getCategoriesByParent(parentId?: number): Promise<Category[]>;
  getAllCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;

  // Products
  getProduct(id: number): Promise<Product | undefined>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  getProductsByCategory(categoryId: number): Promise<Product[]>;
  getAllProducts(): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    return await cacheManager.getOrSet(
      CACHE_KEYS.USER_PROFILE(id),
      async () => {
        const [user] = await db.select().from(users).where(eq(users.id, id));
        return user || undefined;
      },
      CACHE_TTL.LONG
    );
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getChatSession(id: number): Promise<ChatSession | undefined> {
    const [session] = await db.select().from(chatSessions).where(eq(chatSessions.id, id));
    return session || undefined;
  }

  async getChatSessionsByUser(userId: number): Promise<ChatSession[]> {
    const startTime = Date.now();
    
    // Try multi-tier cache first
    const cachedResult = await CacheService.get<ChatSession[]>(CACHE_KEYS.USER_SESSION(userId));
    if (cachedResult) {
      ConnectionOptimizer.recordQuery(Date.now() - startTime);
      return cachedResult;
    }

    const result = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .orderBy(desc(chatSessions.createdAt));

    const duration = Date.now() - startTime;
    ConnectionOptimizer.recordQuery(duration);

    // Cache result in multi-tier system
    CacheService.set(CACHE_KEYS.USER_SESSION(userId), result, CACHE_TTL.MEDIUM);
    
    return result;
  }

  async createChatSession(insertSession: InsertChatSession): Promise<ChatSession> {
    const [session] = await db
      .insert(chatSessions)
      .values(insertSession)
      .returning();
    
    // Invalidate user sessions cache when a new session is created
    if (insertSession.userId) {
      cacheManager.invalidateUserCache(insertSession.userId);
      CacheService.delete(CACHE_KEYS.USER_SESSION(insertSession.userId));
    }
    
    return session;
  }

  async deleteChatSession(id: number): Promise<void> {
    // Get the session first to know which user's cache to invalidate
    const session = await db.select().from(chatSessions).where(eq(chatSessions.id, id)).limit(1);
    const userId = session[0]?.userId;
    
    // Get all messages for this session to delete associated images
    const sessionMessages = await db.select().from(messages).where(eq(messages.sessionId, id));
    
    // Delete images associated with these messages
    for (const message of sessionMessages) {
      await db.delete(images).where(eq(images.messageId, message.id));
    }
    
    // Delete messages
    await db.delete(messages).where(eq(messages.sessionId, id));
    
    // Delete session
    await db.delete(chatSessions).where(eq(chatSessions.id, id));
    
    // Invalidate user sessions cache
    if (userId) {
      cacheManager.invalidateUserCache(userId);
      CacheService.delete(CACHE_KEYS.USER_SESSION(userId));
    }
  }

  async getMessage(id: number): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async getMessagesBySession(sessionId: number): Promise<Message[]> {
    const startTime = Date.now();
    
    // Try multi-tier cache first
    const cachedResult = await CacheService.get<Message[]>(CACHE_KEYS.CHAT_MESSAGES(sessionId));
    if (cachedResult) {
      ConnectionOptimizer.recordQuery(Date.now() - startTime);
      return cachedResult;
    }

    // Optimized database query with prepared statement
    const result = await db
      .select()
      .from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt);

    const duration = Date.now() - startTime;
    ConnectionOptimizer.recordQuery(duration);

    // Cache result in multi-tier system
    CacheService.set(CACHE_KEYS.CHAT_MESSAGES(sessionId), result, CACHE_TTL.SHORT);
    
    return result;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db
      .insert(messages)
      .values(insertMessage)
      .returning();
    
    // Invalidate cache for this session
    if (insertMessage.sessionId) {
      cacheManager.invalidateSessionCache(insertMessage.sessionId);
    }
    
    return message;
  }

  async updateMessage(id: number, updates: Partial<Message>): Promise<Message | undefined> {
    const [message] = await db
      .update(messages)
      .set(updates)
      .where(eq(messages.id, id))
      .returning();
    
    // Invalidate cache for this session
    if (message?.sessionId) {
      cacheManager.invalidateSessionCache(message.sessionId);
    }
    
    return message || undefined;
  }

  async getImage(id: number): Promise<Image | undefined> {
    const [image] = await db.select().from(images).where(eq(images.id, id));
    return image || undefined;
  }

  async getImageByMessageId(messageId: number): Promise<Image | undefined> {
    const [image] = await db.select().from(images).where(eq(images.messageId, messageId));
    return image || undefined;
  }

  async createImage(insertImage: InsertImage): Promise<Image> {
    const [image] = await db
      .insert(images)
      .values(insertImage)
      .returning();
    return image;
  }

  async updateImage(id: number, updates: Partial<Image>): Promise<Image | undefined> {
    const [image] = await db
      .update(images)
      .set(updates)
      .where(eq(images.id, id))
      .returning();
    return image || undefined;
  }

  // Categories
  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.slug, slug));
    return category || undefined;
  }

  async getCategoriesByParent(parentId?: number): Promise<Category[]> {
    if (parentId === undefined) {
      return await db.select().from(categories).where(sql`${categories.parentId} IS NULL`);
    }
    return await db.select().from(categories).where(eq(categories.parentId, parentId));
  }

  async getAllCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const [category] = await db
      .insert(categories)
      .values(insertCategory)
      .returning();
    return category;
  }

  // Products
  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.slug, slug));
    return product || undefined;
  }

  async getProductsByCategory(categoryId: number): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.categoryId, categoryId));
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const [product] = await db
      .insert(products)
      .values(insertProduct)
      .returning();
    return product;
  }
}

export const storage = new DatabaseStorage();
