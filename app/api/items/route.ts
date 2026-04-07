import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getWatchlist, addToWatchlist } from "@/lib/storage";
import { WatchlistItem } from "@/lib/search";

export async function GET() {
  try {
    const items = await getWatchlist();
    return NextResponse.json(items);
  } catch (e) {
    return NextResponse.json({ error: "Failed to load watchlist" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { item, size, threshold, email } = body;

    if (!item || !threshold || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const newItem: WatchlistItem = {
      id: uuidv4(),
      item,
      size: size || "",
      threshold: Number(threshold),
      email,
      addedAt: new Date().toISOString(),
      status: "watching",
      lastResult: null,
    };

    await addToWatchlist(newItem);
    return NextResponse.json(newItem, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: "Failed to add item" }, { status: 500 });
  }
}
