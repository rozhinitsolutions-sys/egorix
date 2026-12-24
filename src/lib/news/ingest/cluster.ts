import { isSameStory, titleTokens } from "../text";
import type { Article, CategoryId, RawItem } from "../types";

export type Story = {
  /** Official exchange rates, when the reports name sums in foreign money. */
  rates?: string;
  items: RawItem[];
  tokens: string[];
  /** Sum of source weights: a story many trusted sources carry ranks first. */
  score: number;
  newest: string;
  /** Set by the editor-in-chief step. */
  category?: CategoryId;
};

/**
 * Groups items from different sources that report the same event.
 * Greedy single pass: cheap, deterministic and good enough for headlines.
 */
export function clusterItems(items: RawItem[]): Story[] {
  const stories: Story[] = [];
  const sorted = [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  for (const item of sorted) {
    const tokens = titleTokens(item.title);
    const story = stories.find((s) => isSameStory(s.tokens, tokens));
    if (story) {
      // One item per newsroom is enough.
      if (!story.items.some((i) => i.outlet === item.outlet)) {
        story.items.push(item);
        story.score += item.weight;
      }
    } else {
      stories.push({ items: [item], tokens, score: item.weight, newest: item.publishedAt });
    }
  }
  return stories.sort((a, b) => b.score - a.score || b.newest.localeCompare(a.newest));
}

/** The already published article that covers this story, if any. */
export function findExistingArticle(story: Story, recent: Article[]): Article | undefined {
  return recent.find((a) => isSameStory(story.tokens, a.storyKey.split(" ").filter(Boolean)));
}
