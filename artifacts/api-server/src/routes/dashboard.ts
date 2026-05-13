import { Router } from "express";
import { db, businessesTable, socialAccountsTable, postsTable } from "@workspace/db";
import { eq, count, and, desc } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router = Router();

// Dashboard stats
router.get("/stats", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const [businessCount] = await db
    .select({ count: count() })
    .from(businessesTable)
    .where(eq(businessesTable.userId, userId));

  const [accountCount] = await db
    .select({ count: count() })
    .from(socialAccountsTable)
    .where(eq(socialAccountsTable.userId, userId));

  const allPosts = await db
    .select({ status: postsTable.status })
    .from(postsTable)
    .where(eq(postsTable.userId, userId));

  const published = allPosts.filter((p) => p.status === "published").length;
  const scheduled = allPosts.filter((p) => p.status === "scheduled").length;
  const failed = allPosts.filter((p) => p.status === "failed").length;
  const draft = allPosts.filter((p) => p.status === "draft").length;
  const total = allPosts.length;
  const successRate = total > 0 ? Math.round((published / total) * 100) : 0;

  return res.json({
    totalBusinesses: businessCount.count,
    totalPosts: total,
    publishedPosts: published,
    scheduledPosts: scheduled,
    failedPosts: failed,
    draftPosts: draft,
    connectedAccounts: accountCount.count,
    successRate,
  });
});

// Recent activity
router.get("/activity", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = parsed.success && parsed.data.limit ? parsed.data.limit : 10;

  const recentPosts = await db
    .select({
      id: postsTable.id,
      platform: postsTable.platform,
      status: postsTable.status,
      content: postsTable.content,
      createdAt: postsTable.createdAt,
      companyName: businessesTable.companyName,
    })
    .from(postsTable)
    .leftJoin(businessesTable, eq(postsTable.businessId, businessesTable.id))
    .where(eq(postsTable.userId, userId))
    .orderBy(desc(postsTable.createdAt))
    .limit(limit);

  const activity = recentPosts.map((p) => ({
    id: p.id,
    type: "post",
    message: p.content.slice(0, 80) + (p.content.length > 80 ? "..." : ""),
    platform: p.platform,
    status: p.status,
    businessName: p.companyName ?? null,
    createdAt: p.createdAt.toISOString(),
  }));

  return res.json(activity);
});

// Post stats grouped by platform and status
router.get("/post-stats", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const posts = await db
    .select({
      platform: postsTable.platform,
      status: postsTable.status,
    })
    .from(postsTable)
    .where(eq(postsTable.userId, userId));

  const groups: Record<string, number> = {};
  for (const post of posts) {
    const key = `${post.platform}|${post.status}`;
    groups[key] = (groups[key] ?? 0) + 1;
  }

  const result = Object.entries(groups).map(([key, cnt]) => {
    const [platform, status] = key.split("|");
    return { platform: platform!, status: status!, count: cnt };
  });

  return res.json(result);
});

export default router;
