import { NextRequest, NextResponse } from "next/server";
import { removeFromWatchlist, getWatchlist, updateWatchlistItem } from "@/lib/storage";
import { searchItem } from "@/lib/search";
import { sendNotification } from "@/lib/email";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await removeFromWatchlist(params.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to remove item" }, { status: 500 });
  }
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  // Manual "search now" trigger for a single item
  try {
    const list = await getWatchlist();
    const item = list.find((i) => i.id === params.id);
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    const result = await searchItem(item);
    if (!result) {
      return NextResponse.json({ error: "Search failed" }, { status: 500 });
    }

    const matches = result.listings?.filter(
      (l) => l.discount_pct >= item.threshold
    ) ?? [];

    await updateWatchlistItem(item.id, {
      lastChecked: new Date().toISOString(),
      lastResult: result,
      status: result.not_found ? "not_found" : matches.length > 0 ? "found" : "watching",
    });

    if (matches.length > 0) {
      try {
        await sendNotification(item, result, matches);
      } catch (e) {
        console.error("Email failed:", e);
      }
    }

    return NextResponse.json({ result, matches });
  } catch (e) {
    return NextResponse.json({ error: "Search failed" }, { status: 500 });
  }
}
