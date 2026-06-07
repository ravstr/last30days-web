import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, searchesTable } from "@workspace/db";
import {
  CreateSearchBody,
  GetSearchParams,
  DeleteSearchParams,
  EnableShareParams,
  GetSharedBriefParams,
  GetSearchHtmlParams,
  ListSearchesResponse,
  GetSearchResponse,
  EnableShareResponse,
} from "@workspace/api-zod";
import { runEngine } from "../lib/engine";
import { generateShareSlug, buildHtmlBrief } from "../lib/brief";

const router: IRouter = Router();

function serializeSearch(s: Record<string, unknown>) {
  return {
    ...s,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
    completedAt: s.completedAt instanceof Date ? (s.completedAt as Date).toISOString() : s.completedAt,
  };
}

router.get("/searches", async (_req, res): Promise<void> => {
  const searches = await db
    .select()
    .from(searchesTable)
    .orderBy(searchesTable.createdAt);
  const sorted = [...searches]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeSearch);
  res.json(ListSearchesResponse.parse(sorted));
});

router.post("/searches", async (req, res): Promise<void> => {
  const parsed = CreateSearchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [search] = await db
    .insert(searchesTable)
    .values({ topic: parsed.data.topic, status: "pending" })
    .returning();

  // Fire and forget — engine runs async
  runEngine(search.id, search.topic, parsed.data.sources).catch((err) => {
    req.log.error({ err, searchId: search.id }, "Engine run failed");
  });

  res.status(201).json(GetSearchResponse.parse(serializeSearch(search)));
});

router.get("/searches/:id", async (req, res): Promise<void> => {
  const params = GetSearchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [search] = await db
    .select()
    .from(searchesTable)
    .where(eq(searchesTable.id, id));

  if (!search) {
    res.status(404).json({ error: "Search not found" });
    return;
  }

  res.json(GetSearchResponse.parse(serializeSearch(search)));
});

router.delete("/searches/:id", async (req, res): Promise<void> => {
  const params = DeleteSearchParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [deleted] = await db
    .delete(searchesTable)
    .where(eq(searchesTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Search not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/searches/:id/share", async (req, res): Promise<void> => {
  const params = EnableShareParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [existing] = await db
    .select()
    .from(searchesTable)
    .where(eq(searchesTable.id, id));

  if (!existing) {
    res.status(404).json({ error: "Search not found" });
    return;
  }

  const slug = existing.shareSlug ?? generateShareSlug();

  const [updated] = await db
    .update(searchesTable)
    .set({ shareSlug: slug, shareEnabled: true })
    .where(eq(searchesTable.id, id))
    .returning();

  const host = req.get("host") ?? "localhost";
  const protocol = req.protocol;
  const shareUrl = `${protocol}://${host}/share/${slug}`;

  res.json(EnableShareResponse.parse({ shareSlug: slug, shareUrl }));
});

router.get("/share/:slug", async (req, res): Promise<void> => {
  const params = GetSharedBriefParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const slug = Array.isArray(req.params.slug)
    ? req.params.slug[0]
    : req.params.slug;

  const [search] = await db
    .select()
    .from(searchesTable)
    .where(eq(searchesTable.shareSlug, slug));

  if (!search || !search.shareEnabled) {
    res.status(404).json({ error: "Shared brief not found" });
    return;
  }

  res.json(GetSearchResponse.parse(serializeSearch(search)));
});

router.get("/searches/:id/html", async (req, res): Promise<void> => {
  const params = GetSearchHtmlParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  const [search] = await db
    .select()
    .from(searchesTable)
    .where(eq(searchesTable.id, id));

  if (!search || search.status !== "completed") {
    res.status(404).json({ error: "Search result not found or not yet completed" });
    return;
  }

  // Prefer engine-native HTML (--emit=html); fall back to markdown render if unavailable
  let html: string;
  if (search.resultHtml) {
    html = search.resultHtml;
  } else if (search.resultMarkdown) {
    html = buildHtmlBrief(search.topic, search.resultMarkdown);
  } else {
    res.status(404).json({ error: "No HTML output available for this search" });
    return;
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="last30days-${search.topic.replace(/[^a-z0-9]/gi, "-").toLowerCase()}.html"`,
  );
  res.send(html);
});

export default router;
