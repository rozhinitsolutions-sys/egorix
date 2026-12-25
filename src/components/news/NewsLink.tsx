"use client";

import { useState, type ComponentProps } from "react";
import { Link } from "@/i18n/routing";

/**
 * A link that loads its page ahead only when the reader reaches for it. By default
 * Next.js does so for every link in sight, some thirty pages on the front page alone.
 */
export default function NewsLink(props: ComponentProps<typeof Link>) {
  const [wanted, setWanted] = useState(false);
  const reach = () => setWanted(true);
  return <Link prefetch={wanted ? null : false} onMouseEnter={reach} onTouchStart={reach} onFocus={reach} {...props} />;
}
