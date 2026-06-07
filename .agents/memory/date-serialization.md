---
name: Drizzle Date serialization before Zod
description: Drizzle timestamp columns return JS Date objects; Zod string() schemas reject them
---

When Drizzle returns rows with `timestamp` columns, those fields are JS `Date` objects. If the OpenAPI/Zod schema typed them as `string().nullish()`, calling `.parse(row)` throws a ZodError.

**Rule:** Always serialize Date fields to ISO strings before passing DB rows to Zod schemas.

```ts
function serializeSearch(s: Record<string, unknown>) {
  return {
    ...s,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
    completedAt: s.completedAt instanceof Date ? (s.completedAt as Date).toISOString() : s.completedAt,
  };
}
```

**Why:** Zod codegen from OpenAPI produces `z.string()` for date fields; Drizzle produces `Date`.

**How to apply:** Apply to every DB select result before calling `SchemaName.parse()` in route handlers.
