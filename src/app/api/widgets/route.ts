import { NextResponse } from "next/server";
import { getWidgets } from "@/lib/news/widgets";

/**
 * Weather and rates, asked for by the reader's browser. They change all day, while
 * the pages around them are kept ready for hours and would show old numbers.
 */
export async function GET() {
  const data = await getWidgets();
  // An outside service that failed gets another chance soon.
  const shared = data.weather.length > 0 && data.rates ? 600 : 60;
  return NextResponse.json(data, { headers: { "cache-control": `public, max-age=${shared / 2}, s-maxage=${shared}, stale-while-revalidate=600` } });
}
