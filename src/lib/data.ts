import { sampleProperties } from "@/data/sample-properties";
import { sampleTerraceSpec } from "@/data/specs/sample-terrace";
import { sampleTerraceGlbSpec } from "@/data/specs/sample-terrace-glb";
import type { Property } from "@/data/types";
import type { PropertyModelSpec } from "@/viewer/spec/types";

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

const modelSpecs: PropertyModelSpec[] = [sampleTerraceSpec, sampleTerraceGlbSpec];

export async function getModelSpec(id: string): Promise<PropertyModelSpec | undefined> {
  return modelSpecs.find((s) => s.id === id);
}
