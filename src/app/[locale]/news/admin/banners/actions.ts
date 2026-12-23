"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { z } from "zod";
import { isAdmin } from "@/lib/news/auth";
import { BANNER_SLOTS, SLOT_IDS } from "@/lib/news/banners";
import { getStore } from "@/lib/news/store";

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("unauthorized");
}

const day = z.union([z.literal("").transform(() => null), z.iso.date()]);
const Form = z.object({
  slot: z.enum(SLOT_IDS),
  advertiser: z.string().trim().min(2).max(80),
  link: z.url({ protocol: /^https$/ }).max(500),
  startsOn: day,
  endsOn: day,
});

export async function addBanner(locale: string, formData: FormData) {
  await requireAdmin();
  const done = (notice: string) => redirect(`/${locale}/news/admin/banners?notice=${notice}`);
  const parsed = Form.safeParse(Object.fromEntries(["slot", "advertiser", "link", "startsOn", "endsOn"].map((k) => [k, formData.get(k) ?? ""])));
  const file = formData.get("image");
  if (!parsed.success || !(file instanceof File) || file.size === 0) return done("invalid");
  const { slot, startsOn, endsOn } = parsed.data;
  if (startsOn && endsOn && endsOn < startsOn) return done("dates");
  let jpeg: Buffer;
  try {
    // The whole picture is kept: an advertiser's text must not be cut off.
    const { width, height } = BANNER_SLOTS[slot];
    jpeg = await sharp(Buffer.from(await file.arrayBuffer()))
      .resize(width, height, { fit: "contain", background: "#111111" })
      .flatten({ background: "#111111" })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
  } catch {
    return done("image");
  }
  const store = getStore();
  const imageUrl = await store.saveImage(`banner-${randomUUID()}.jpg`, jpeg);
  await store.addBanner({ ...parsed.data, imageUrl, active: true });
  revalidatePath("/", "layout");
  done("added");
}

export async function toggleBanner(id: string, active: boolean) {
  await requireAdmin();
  await getStore().setBannerActive(id, active);
  revalidatePath("/", "layout");
}

export async function removeBanner(id: string) {
  await requireAdmin();
  await getStore().deleteBanner(id);
  revalidatePath("/", "layout");
}
