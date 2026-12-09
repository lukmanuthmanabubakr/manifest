import type { Request } from "express";

// No accounts in the demo, so the reviewer name comes from a header.
export function reviewerOf(req: Request): string {
  const name = req.header("x-reviewer")?.trim();
  if (!name) return "anonymous";
  return name.slice(0, 60);
}