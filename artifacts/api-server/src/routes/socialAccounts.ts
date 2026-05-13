import { Router } from "express";
import { db, socialAccountsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  ListSocialAccountsQueryParams,
  CreateSocialAccountBody,
  DeleteSocialAccountParams,
} from "@workspace/api-zod";

const router = Router();

// List social accounts
router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = ListSocialAccountsQueryParams.safeParse(req.query);
  const businessId = parsed.success ? parsed.data.businessId : undefined;

  const conditions = [eq(socialAccountsTable.userId, userId)];
  if (businessId) {
    conditions.push(eq(socialAccountsTable.businessId, businessId));
  }

  const accounts = await db
    .select()
    .from(socialAccountsTable)
    .where(and(...conditions));

  return res.json(
    accounts.map((a) => ({
      ...a,
      accessToken: undefined,
      createdAt: a.createdAt.toISOString(),
    })),
  );
});

// Connect a social account
router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const parsed = CreateSocialAccountBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });

  const data = parsed.data;
  const [account] = await db
    .insert(socialAccountsTable)
    .values({
      userId,
      businessId: data.businessId,
      platform: data.platform,
      accountName: data.accountName,
      accountId: data.accountId,
      accessToken: data.accessToken,
      pageId: data.pageId ?? null,
      pageName: data.pageName ?? null,
    })
    .returning();

  return res.status(201).json({
    ...account,
    accessToken: undefined,
    createdAt: account.createdAt.toISOString(),
  });
});

// Disconnect a social account
router.delete("/:id", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { id } = DeleteSocialAccountParams.parse({ id: Number(req.params.id) });
  const [existing] = await db
    .select()
    .from(socialAccountsTable)
    .where(and(eq(socialAccountsTable.id, id), eq(socialAccountsTable.userId, userId)));
  if (!existing) return res.status(404).json({ error: "Not found" });

  await db.delete(socialAccountsTable).where(eq(socialAccountsTable.id, id));
  return res.status(204).send();
});

export default router;
