"use client";

import { useSyncExternalStore } from "react";
import { dayIn } from "@/lib/news/intl";

const never = () => () => {};

/** Today (YYYY-MM-DD) in the site's time zone. The server says null: its copy of the page may be opened on another day. */
export const useToday = (timeZone: string): string | null => useSyncExternalStore(never, () => dayIn(timeZone), () => null);
