import { newsConfig } from "./config";

export function articlePath(locale: string, slug: string): string {
  return `/${locale}/news/${slug}`;
}

export function absoluteUrl(path: string): string {
  return `${newsConfig.siteUrl}${path}`;
}
