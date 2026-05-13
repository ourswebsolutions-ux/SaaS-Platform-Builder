import { Router } from "express";
import { db, businessesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  CreateBusinessBody,
  UpdateBusinessBody,
  GetBusinessParams,
  UpdateBusinessParams,
  DeleteBusinessParams,
  GeneratePostsParams,
} from "@workspace/api-zod";

const router = Router();

// List all businesses for the current user
router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const businesses = await db
    .select()
    .from(businessesTable)
    .where(eq(businessesTable.userId, userId));

  return res.json(
    businesses.map((b) => ({
      ...b,
      postTypes: b.postTypes ?? [],
      createdAt: b.createdAt.toISOString(),
    })),
  );
});

// Create a new business
router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateBusinessBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  const data = parsed.data;
  const [business] = await db
    .insert(businessesTable)
    .values({
      userId,
      companyName: data.companyName,
      website: data.website ?? null,
      email: data.email ?? null,
      phone: data.phone ?? null,
      logoUrl: data.logoUrl ?? null,
      industry: data.industry,
      brandTone: data.brandTone,
      postTypes: data.postTypes ?? [],
      postFrequency: data.postFrequency,
      customFrequencyHours: data.customFrequencyHours ?? null,
    })
    .returning();

  return res.status(201).json({
    ...business,
    postTypes: business.postTypes ?? [],
    createdAt: business.createdAt.toISOString(),
  });
});

// Get a single business
router.get("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = GetBusinessParams.parse({ id: Number(req.params.id) });
  const [business] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, userId)));

  if (!business) return res.status(404).json({ error: "Not found" });

  return res.json({
    ...business,
    postTypes: business.postTypes ?? [],
    createdAt: business.createdAt.toISOString(),
  });
});

// Update a business
router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = UpdateBusinessParams.parse({ id: Number(req.params.id) });
  const parsed = UpdateBusinessBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  const [existing] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  const data = parsed.data;
  const [updated] = await db
    .update(businessesTable)
    .set({
      ...(data.companyName !== undefined && { companyName: data.companyName }),
      ...(data.website !== undefined && { website: data.website }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.phone !== undefined && { phone: data.phone }),
      ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl }),
      ...(data.industry !== undefined && { industry: data.industry }),
      ...(data.brandTone !== undefined && { brandTone: data.brandTone }),
      ...(data.postTypes !== undefined && { postTypes: data.postTypes }),
      ...(data.postFrequency !== undefined && { postFrequency: data.postFrequency }),
      ...(data.customFrequencyHours !== undefined && { customFrequencyHours: data.customFrequencyHours }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
    })
    .where(eq(businessesTable.id, id))
    .returning();

  return res.json({
    ...updated,
    postTypes: updated.postTypes ?? [],
    createdAt: updated.createdAt.toISOString(),
  });
});

// Delete a business
router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = DeleteBusinessParams.parse({ id: Number(req.params.id) });
  const [existing] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  await db.delete(businessesTable).where(eq(businessesTable.id, id));
  return res.status(204).send();
});

// Generate posts for a business (AI stub - generates sample posts)
router.post("/:id/generate-posts", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = GeneratePostsParams.parse({ id: Number(req.params.id) });
  const [business] = await db
    .select()
    .from(businessesTable)
    .where(and(eq(businessesTable.id, id), eq(businessesTable.userId, userId)));
  if (!business) return res.status(404).json({ error: "Not found" });

  const { postsTable } = await import("@workspace/db");

  const postTypes = (business.postTypes?.length ? business.postTypes : ["educational", "service_promotion"]) as string[];
  const platforms = ["linkedin", "facebook"] as const;
  const toneMap: Record<string, string> = {
    formal: "in a formal, authoritative tone",
    casual: "in a friendly, conversational tone",
    professional: "in a professional, polished tone",
  };
  const tone = toneMap[business.brandTone] ?? "professionally";

  const sampleContents = [
    {
      postType: "educational",
      content: `At ${business.companyName}, we believe in empowering our community with knowledge. Here's a key insight about ${business.industry} that can help you make better decisions. Stay curious and keep learning — that's how we all grow together. ${tone}`,
      hashtags: `#${business.industry.replace(/\s+/g, "")} #Education #Innovation`,
    },
    {
      postType: "service_promotion",
      content: `Discover what makes ${business.companyName} the trusted choice in ${business.industry}. Our team is dedicated to delivering exceptional results for every client. Ready to get started? Reach out today and let's build something great together. ${tone}`,
      hashtags: `#${business.industry.replace(/\s+/g, "")} #BusinessGrowth #Services`,
    },
    {
      postType: "offer",
      content: `Exciting news from ${business.companyName}! We're rolling out a special opportunity for new and existing clients in ${business.industry}. Don't miss out — this limited-time offer is our way of saying thank you for your continued trust and support.`,
      hashtags: `#SpecialOffer #${business.industry.replace(/\s+/g, "")} #LimitedTime`,
    },
  ];

  const scheduledAt = new Date();
  const insertedPosts = [];

  for (let i = 0; i < Math.min(postTypes.length, 3); i++) {
    const sample = sampleContents[i % sampleContents.length];
    const platform = platforms[i % platforms.length];
    scheduledAt.setHours(scheduledAt.getHours() + (i + 1) * 6);

    const [post] = await db
      .insert(postsTable)
      .values({
        businessId: id,
        userId,
        platform,
        content: sample.content,
        hashtags: sample.hashtags,
        status: "draft",
        postType: (postTypes[i] ?? sample.postType) as string,
        scheduledAt: new Date(scheduledAt),
      })
      .returning();

    insertedPosts.push({
      ...post,
      createdAt: post.createdAt.toISOString(),
      scheduledAt: post.scheduledAt?.toISOString() ?? null,
      publishedAt: post.publishedAt?.toISOString() ?? null,
    });
  }

  return res.json({
    generated: insertedPosts.length,
    message: `Generated ${insertedPosts.length} draft posts for ${business.companyName}`,
    posts: insertedPosts,
  });
});

export default router;
