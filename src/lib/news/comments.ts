import type { Comment } from "./types";

/** What visitors may see of a comment (no IP hash, no moderation note). */
export type PublicComment = Pick<Comment, "id" | "parentId" | "authorName" | "body" | "createdAt">;

export function toPublic(c: Comment): PublicComment {
  return { id: c.id, parentId: c.parentId, authorName: c.authorName, body: c.body, createdAt: c.createdAt };
}
