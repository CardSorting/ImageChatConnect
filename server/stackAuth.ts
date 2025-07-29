import type { Express, RequestHandler } from "express";
import { stackServerApp } from "../stack";
import { storage } from "./storage";

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  try {
    // Get the authorization header or cookies from the request
    const authHeader = req.headers.authorization;
    let token = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies?.['stack-auth-token']) {
      token = req.cookies['stack-auth-token'];
    }

    if (!token) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // For now, we'll need to decode the JWT token manually or use Stack's server methods
    // This is a simplified approach - in production you'd verify the JWT properly
    try {
      const user = await stackServerApp.getUser({ tokenStore: "nextjs-cookie" });
      
      if (!user) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Store user info in request for compatibility with existing code
      (req as any).user = {
        claims: {
          sub: user.id,
          email: user.primaryEmail || user.primaryEmailAuthFactor?.email || '',
          first_name: user.displayName?.split(' ')[0] || '',
          last_name: user.displayName?.split(' ').slice(1).join(' ') || '',
          profile_image_url: user.profileImageUrl || null
        }
      };

      // Upsert user to database
      await storage.upsertUser({
        id: user.id,
        email: user.primaryEmail || user.primaryEmailAuthFactor?.email || '',
        firstName: user.displayName?.split(' ')[0] || '',
        lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
        profileImageUrl: user.profileImageUrl || null,
      });

      next();
    } catch (stackError) {
      console.error('Stack auth error:', stackError);
      return res.status(401).json({ message: "Unauthorized" });
    }
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ message: "Unauthorized" });
  }
};