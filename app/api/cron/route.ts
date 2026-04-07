import { NextRequest, NextResponse } from "next/server";
import { getWatchlist, updateWatchlistItem } from "@/lib/storage";
import { searchItem } from "@/lib/search";
import { sendNotification } from "@/lib/email";

export const maxDuration = 300; // 5 min max for Vercel

export async function GET(req: NextRequest) {
  // Verify this is a legitimate Vercel cron request
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await getWatchlist();
  const results: { id: string; status: string }[] = [];

  for (const item of items) {
    try {
      const result = await searchItem(item);
      if (!result) {
        results.push({ id: item.id, status: "search_failed" });
        continue;
      }

      const matches = result.listings?.filter(
        (l) => l.discount_pct >= item.threshold
      ) ?? [];

      await updateWatchlistItem(item.id, {
        lastChecked: new Date().toISOString(),
        lastResult: result,
        status: result.not_found
          ? "not_found"
          : matches.length > 0
          ? "found"
          : "watching",
      });

      if (matches.length > 0) {
        await sendNotification(item, result, matches);
        results.push({ id: item.id, status: "notified" });
      } else {
        results.push({ id: item.id, status: "no_match" });
      }
    } catch (e) {
      console.error(`Cron failed for item ${item.id}:`, e);
      results.push({ id: item.id, status: "error" });
    }
  }

  return NextResponse.json({ ran: results.length, results });
}
