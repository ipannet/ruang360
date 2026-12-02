import { sampleProperties } from "@/data/sample-properties";
import type { Property } from "@/data/types";

/**
 * Data access boundary. Pages call these functions only, so the static sample
 * data can later be replaced by Supabase without changing any page.
 */
export async function getProperties(): Promise<Property[]> {
  return sampleProperties;
}

export async function getPropertyBySlug(slug: string): Promise<Property | undefined> {
  return sampleProperties.find((p) => p.slug === slug);
}
