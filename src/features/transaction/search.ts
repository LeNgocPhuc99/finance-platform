import { CATEGORIES } from "@/constants/categories";

/**
 * PostgREST `or` filter matching the description, or a category by its label.
 */
export function buildSearchFilter(search: string) {
  // Escape LIKE wildcards first, then the quoted PostgREST value.
  // PostgREST also reads `*` as a wildcard, so it becomes "any one character".
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&").replace(/\*/g, "_")}%`;
  const quoted = `"${pattern.replace(/["\\]/g, "\\$&")}"`;

  const needle = search.toLowerCase();
  const categories = Object.entries(CATEGORIES)
    .filter(([, category]) => category.label.toLowerCase().includes(needle))
    .map(([key]) => key);

  const filters = [`description.ilike.${quoted}`];
  if (categories.length > 0) {
    filters.push(`category.in.(${categories.join(",")})`);
  }
  return filters.join(",");
}
