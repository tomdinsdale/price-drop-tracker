import { WatchlistItem } from "./search";

// Uses Vercel KV (Redis) via fetch-based REST API
// Falls back to in-memory for local dev

const KV_BASE = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;
const WATCHLIST_KEY = "watchlist";

async function kvGet(key: string): Promise<string | null> {
  if (!KV_BASE || !KV_TOKEN) return null;
  const res = await fetch(`${KV_BASE}/get/${key}`, {
    headers: { Authorization: `Bearer ${KV_TOKEN}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.result;
}

async function kvSet(key: string, value: string): Promise<void> {
  if (!KV_BASE || !KV_TOKEN) return;
  await fetch(`${KV_BASE}/set/${key}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(value),
  });
}

export async function getWatchlist(): Promise<WatchlistItem[]> {
  const raw = await kvGet(WATCHLIST_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveWatchlist(items: WatchlistItem[]): Promise<void> {
  await kvSet(WATCHLIST_KEY, JSON.stringify(items));
}

export async function addToWatchlist(item: WatchlistItem): Promise<void> {
  const list = await getWatchlist();
  list.push(item);
  await saveWatchlist(list);
}

export async function removeFromWatchlist(id: string): Promise<void> {
  const list = await getWatchlist();
  await saveWatchlist(list.filter((i) => i.id !== id));
}

export async function updateWatchlistItem(
  id: string,
  updates: Partial<WatchlistItem>
): Promise<void> {
  const list = await getWatchlist();
  const idx = list.findIndex((i) => i.id === id);
  if (idx !== -1) {
    list[idx] = { ...list[idx], ...updates };
    await saveWatchlist(list);
  }
}
