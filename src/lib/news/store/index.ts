import { newsConfig } from "../config";
import { FileStore } from "./file-store";
import { SupabaseStore } from "./supabase-store";
import type { NewsStore } from "./types";

let store: NewsStore | null = null;

/** Supabase when SUPABASE_SERVICE_ROLE_KEY is set, otherwise a local JSON file. */
export function getStore(): NewsStore {
  if (store) return store;
  const { supabaseUrl, supabaseServiceKey, dataDir } = newsConfig.storage;
  store = supabaseUrl && supabaseServiceKey ? new SupabaseStore(supabaseUrl, supabaseServiceKey) : new FileStore(dataDir);
  return store;
}

export type { NewsStore } from "./types";
