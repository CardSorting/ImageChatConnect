import { fal } from "@fal-ai/client";

// Configure FAL client
fal.config({
  credentials: import.meta.env.VITE_FAL_KEY || import.meta.env.VITE_FAL_API_KEY || process.env.FAL_KEY || process.env.FAL_API_KEY || "your-fal-key"
});

export { fal };
