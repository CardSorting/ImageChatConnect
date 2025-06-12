import { db } from "../server/db";
import { categories, products } from "../shared/schema";
import { eq } from "drizzle-orm";

// Product data from CSV
const productData = [
  {
    name: "Unisex Heavy Cotton Tee",
    category: "Catalog/Men's Clothing/T-shirts/Unisex Heavy Cotton Tee",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d947dc66ff46a28c00e4f5"
  },
  {
    name: "Sublimation Socks", 
    category: "Catalog/Accessories/Socks/Sublimation Socks",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d81786ae1f0775ec0aef82"
  },
  {
    name: "Unisex Heavy Blend™ Crewneck Sweatshirt",
    category: "Catalog/Men's Clothing/Sweatshirts/Unisex Heavy Blend™ Crewneck Sweatshirt", 
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d8232c53b570547f0b78b3"
  },
  {
    name: "Unisex Heavy Blend™ Hooded Sweatshirt",
    category: "Catalog/Men's Clothing/Hoodies/Unisex Heavy Blend™ Hooded Sweatshirt",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66dedd239da894140e0af9e2"
  },
  {
    name: "Kiss-Cut Stickers",
    category: "Catalog/Home & Living/Magnets & Stickers/Kiss-Cut Stickers",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66c5e3b718c4f0cee80b1e52"
  },
  {
    name: "Velveteen Plush Blanket",
    category: "Catalog/Home & Living/Blankets/Velveteen Plush Blanket",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d5cc9c071dc748fa087e03"
  },
  {
    name: "Kids Heavy Cotton™ Tee",
    category: "Catalog/Kids' Clothing/T-shirts/Kids Heavy Cotton™ Tee",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d95b43b75886ad800456e2"
  },
  {
    name: "Tough Phone Cases",
    category: "Catalog/Accessories/Phone Cases/Tough Phone Cases",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/649964e50b78d16a950b3ace"
  },
  {
    name: "Desk Mat",
    category: "Catalog/Accessories/Mouse Pads/Desk Mat",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66dad443b15b9466730e1f92"
  },
  {
    name: "Infant Fine Jersey Bodysuit",
    category: "Catalog/Kids' Clothing/Baby Clothing/Infant Fine Jersey Bodysuit",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d6d6ed8904a723a800a993"
  },
  {
    name: "Spiral Notebook - Ruled Line",
    category: "Catalog/Home & Living/Journals & Notebooks/Spiral Notebook - Ruled Line",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d824496c2346293e0162c3"
  },
  {
    name: "Custom Pin Buttons",
    category: "Catalog/Accessories/Other/Custom Pin Buttons",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66cc6126821637a4630f6ff3"
  },
  {
    name: "Bumper Stickers",
    category: "Catalog/Accessories/Car Accessories/Bumper Stickers",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d6ef18d7d6613d59099745"
  },
  {
    name: "Mug 11oz",
    category: "Catalog/Home & Living/Mugs/Mug 11oz",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66c42e5361b2691da8085442"
  },
  {
    name: "Puzzle (120, 252, 500-Piece)",
    category: "Catalog/Accessories/Sports & Games/Puzzle (120, 252, 500-Piece)",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/60feb7bf3319dc100900ce17"
  },
  {
    name: "Laptop Sleeve",
    category: "Catalog/Accessories/Bags/Laptop Sleeve",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66dae7e462ae6428c60b4a3e"
  },
  {
    name: "Matte Canvas, Stretched",
    category: "Catalog/Home & Living/Canvas/Matte Canvas, Stretched, 1.25\"",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/6479df21e702a85ac50d76ce"
  },
  {
    name: "Scented Soy Candle, 9oz",
    category: "Catalog/Home & Living/Candles/Scented Soy Candle, 9oz",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d9592a0b45d0811701a942"
  },
  {
    name: "Matte Vertical Posters",
    category: "Catalog/Home & Living/Posters/Matte Vertical Posters",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d868b5023e5c4bec0214b6"
  },
  {
    name: "Tote Bag (AOP)",
    category: "Catalog/Accessories/Bags/Tote Bag (AOP)",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66cc6ee402f99e99cc048c03"
  },
  {
    name: "Youth Heavy Blend Hooded Sweatshirt",
    category: "Catalog/Kids' Clothing/Sweatshirts/Youth Heavy Blend Hooded Sweatshirt",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/673478960d5fd80bdd035cc2"
  },
  {
    name: "Infant Fine Jersey Tee",
    category: "Catalog/Kids' Clothing/Baby Clothing/Infant Fine Jersey Tee",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66c346c97b2c49292e0c7f92"
  },
  {
    name: "Women's Vintage Swimsuit (AOP)",
    category: "Catalog/Women's Clothing/Swimwear/Women's Vintage Swimsuit (AOP)",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d71c7f5b87b7761a073dea"
  },
  {
    name: "Swim Trunks (AOP)",
    category: "Catalog/Men's Clothing/Bottoms/Swim Trunks (AOP)",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d6ebaf832d6633b5059912"
  },
  {
    name: "Pet Food Mat",
    category: "Catalog/Accessories/Pets/Pet Food Mat (12x18)",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66ceeb7efcfa2552820eb122"
  },
  {
    name: "Pet Bandana Collar",
    category: "Catalog/Accessories/Pets/Pet Bandana Collar",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d6e49cddae87362f0f9446"
  },
  {
    name: "Pet Hoodie",
    category: "Catalog/Accessories/Pets/Pet Hoodie",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d06269413c6da9ee058232"
  },
  {
    name: "Men's Slide Sandals",
    category: "Catalog/Men's Clothing/Shoes/Men's Slide Sandals",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d85574ceb510b858099553"
  },
  {
    name: "Flip Flops",
    category: "Catalog/Men's Clothing/Shoes/Flip Flops",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/66d6eb11b493c2e242042e42"
  },
  {
    name: "Winter Neck Gaiter With Drawstring",
    category: "Catalog/Men's Clothing/Winter Neck Gaiter With Drawstring",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/62862da102b057819d07fb6f"
  },
  {
    name: "Snug-Fit Polyester Face Mask",
    category: "Catalog/Accessories/Face Masks/Snug-Fit Polyester Face Mask",
    image: "https://printify.com/cdn-cgi/image/width=520,quality=100,format=avif/https://images.printify.com/api/catalog/643e8fff23251fe2a2056182"
  }
];

function createSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function createCategoryHierarchy() {
  const categoryMap = new Map<string, number>();
  
  // Extract unique category paths
  const categoryPaths = new Set<string>();
  
  productData.forEach(product => {
    const pathParts = product.category.split('/');
    for (let i = 1; i <= pathParts.length; i++) {
      const partialPath = pathParts.slice(0, i).join('/');
      categoryPaths.add(partialPath);
    }
  });

  // Sort paths by depth to create parent categories first
  const sortedPaths = Array.from(categoryPaths).sort((a, b) => {
    return a.split('/').length - b.split('/').length;
  });

  for (const path of sortedPaths) {
    const pathParts = path.split('/');
    const name = pathParts[pathParts.length - 1];
    const slug = createSlug(path);
    
    let parentId = null;
    if (pathParts.length > 1) {
      const parentPath = pathParts.slice(0, -1).join('/');
      parentId = categoryMap.get(parentPath) || null;
    }

    // Check if category already exists
    const [existing] = await db.select().from(categories).where(eq(categories.slug, slug));
    
    if (!existing) {
      const [category] = await db.insert(categories).values({
        name,
        slug,
        parentId,
        path
      }).returning();
      
      categoryMap.set(path, category.id);
      console.log(`Created category: ${name} (${slug})`);
    } else {
      categoryMap.set(path, existing.id);
    }
  }
  
  return categoryMap;
}

async function createProducts(categoryMap: Map<string, number>) {
  for (const productItem of productData) {
    const slug = createSlug(productItem.name);
    const categoryId = categoryMap.get(productItem.category);
    
    if (!categoryId) {
      console.error(`Category not found for product: ${productItem.name}`);
      continue;
    }

    // Check if product already exists
    const [existing] = await db.select().from(products).where(eq(products.slug, slug));
    
    if (!existing) {
      await db.insert(products).values({
        name: productItem.name,
        slug,
        categoryId,
        image: productItem.image,
        price: "29.99", // Default price
        description: `High-quality ${productItem.name} available for customization.`
      });
      console.log(`Created product: ${productItem.name}`);
    }
  }
}

async function populateDatabase() {
  try {
    console.log("Starting database population...");
    
    const categoryMap = await createCategoryHierarchy();
    console.log(`Created ${categoryMap.size} categories`);
    
    await createProducts(categoryMap);
    console.log("Database population completed successfully!");
    
  } catch (error) {
    console.error("Error populating database:", error);
    process.exit(1);
  }
}

populateDatabase();