import type { CurriculumBook } from "../data/preseededBooks";

let cache: CurriculumBook[] | null = null;

async function loadAll(): Promise<CurriculumBook[]> {
  if (!cache) {
    const mod = await import("../data/preseededBooks");
    cache = mod.PRESEEDED_BOOKS;
  }
  return cache;
}

export async function getLocalBookList() {
  const all = await loadAll();
  return all.map(({ text, ...meta }) => meta);
}

export async function getLocalBook(id: string) {
  const all = await loadAll();
  return all.find((b) => b.id === id) || null;
}
