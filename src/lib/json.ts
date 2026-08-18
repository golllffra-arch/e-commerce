import { parseJson } from "./utils";

/** Product JSON-array columns (SQLite stores them as JSON strings). */
export function jsonArray(raw: string | null | undefined): string[] {
  return parseJson<string[]>(raw) ?? [];
}

export function stringifyArray(arr: string[]): string {
  return JSON.stringify(arr);
}