import { Router } from "express";
import { db, postsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  ListPostsQueryParams,
  CreatePostBody,
  GetPostParams,
  UpdatePostParams,
  UpdatePostBody,
  DeletePostParams,
  PublishPostParams,
  ApprovePostParams,
} from "@workspace/api-zod";

const router = Router();

function formatPost(p: typeof postsTable.$inferSelect) {
  return {
    ...p,
    createdAt: p.createdAt.toISOString(),
    scheduledAt: p.scheduledAt?.toISOString() ?? null,
    publishedAt: p.publishedAt?.toISOString() ?? null,
  };
}

// List posts
router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = ListPostsQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const conditions = [eq(postsTable.userId, userId)];
  if (params.businessId) {
    conditions.push(eq(postsTable.businessId, params.businessId));
  }
  if (params.status) {
    conditions.push(eq(postsTable.status, params.status));
  }

  const posts = await db
    .select()
    .from(postsTable)
    .where(and(...conditions))
    .orderBy(desc(postsTable.createdAt))
    .limit(params.limit ?? 50);

  return res.json(posts.map(formatPost));
});

// Create a post
router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  const data = parsed.data;
  const [post] = await db
    .insert(postsTable)
    .values({
      businessId: data.businessId,
      userId,
      socialAccountId: data.socialAccountId ?? null,
      platform: data.platform,
      content: data.content,
      hashtags: data.hashtags ?? null,
      imageUrl: data.imageUrl ?? null,
      status: "draft",
      postType: data.postType,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
    })
    .returning();

  return res.status(201).json(formatPost(post));
});

// Get a single post
router.get("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = GetPostParams.parse({ id: Number(req.params.id) });
  const [post] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, id), eq(postsTable.userId, userId)));

  if (!post) return res.status(404).json({ error: "Not found" });
  return res.json(formatPost(post));
});

// Update a post
router.patch("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = UpdatePostParams.parse({ id: Number(req.params.id) });
  const parsed = UpdatePostBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  const [existing] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, id), eq(postsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  const data = parsed.data;
  const [updated] = await db
    .update(postsTable)
    .set({
      ...(data.content !== undefined && { content: data.content }),
      ...(data.hashtags !== undefined && { hashtags: data.hashtags }),
      ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.scheduledAt !== undefined && { scheduledAt: new Date(data.scheduledAt) }),
    })
    .where(eq(postsTable.id, id))
    .returning();

  return res.json(formatPost(updated));
});

// Delete a post
router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = DeletePostParams.parse({ id: Number(req.params.id) });
  const [existing] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, id), eq(postsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  await db.delete(postsTable).where(eq(postsTable.id, id));
  return res.status(204).send();
});

// Publish a post immediately
router.post("/:id/publish", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = PublishPostParams.parse({ id: Number(req.params.id) });
  const [existing] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, id), eq(postsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  // In a real system this would call LinkedIn/Facebook APIs
  const [updated] = await db
    .update(postsTable)
    .set({ status: "published", publishedAt: new Date() })
    .where(eq(postsTable.id, id))
    .returning();

  return res.json(formatPost(updated));
});

// Approve a draft post
router.post("/:id/approve", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = ApprovePostParams.parse({ id: Number(req.params.id) });
  const [existing] = await db
    .select()
    .from(postsTable)
    .where(and(eq(postsTable.id, id), eq(postsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  const [updated] = await db
    .update(postsTable)
    .set({ status: "scheduled" })
    .where(eq(postsTable.id, id))
    .returning();

  return res.json(formatPost(updated));
});

export default router;
