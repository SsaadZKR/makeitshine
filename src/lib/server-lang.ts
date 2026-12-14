import "server-only";

import { cookies } from "next/headers";

import { normalizeLang, type Lang } from "@/lib/i18n";

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return normalizeLang(store.get("lang")?.value);
}
