import Anthropic from "@anthropic-ai/sdk";

export interface WatchlistItem {
  id: string;
  item: string;
  size: string;
  threshold: number;
  email: string;
  addedAt: string;
  lastChecked?: string;
  lastResult?: SearchResult | null;
  status: "watching" | "found" | "not_found";
}

export interface Listing {
  retailer: string;
  price: number;
  currency: string;
  discount_pct: number;
  url: string;
  in_stock: boolean;
  size_note: string;
  trusted: boolean;
}

export interface SearchResult {
  rrp: number;
  rrp_currency: string;
  rrp_source: string;
  rrp_note?: string;
  listings: Listing[];
  not_found: boolean;
  not_found_note?: string;
  checkedAt: string;
}

const SYSTEM_PROMPT = `You are a price monitoring assistant. Search broadly for fashion items across ALL online retailers.

Priority retailers to check first: END, SSENSE, Farfetch, Mr Porter, MATCHESFASHION, MYTHERESA, HHV, Voo Store, Asphalt Gold, SNEAKERSNSTUFF, Hanon, Slam Jam, Oi Polloi, Très Bien, Dover Street Market.

Then cast a wider net across Google Shopping and any other retailer that stocks the product.

1. Verify RRP from the brand's own site. Flag if a retailer's stated RRP looks inflated.
2. Find ALL current sale prices and calculate discount % vs RRP.
3. Set "trusted": true for listings from the priority retailer list above.

Respond ONLY with a valid JSON object (no markdown, no backticks, no preamble):
{
  "rrp": 000,
  "rrp_currency": "EUR",
  "rrp_source": "brand site or retailer name",
  "rrp_note": "optional",
  "listings": [
    {
      "retailer": "Name",
      "price": 000,
      "currency": "EUR",
      "discount_pct": 00,
      "url": "https://...",
      "in_stock": true,
      "size_note": "available or unknown",
      "trusted": true
    }
  ],
  "not_found": false,
  "not_found_note": ""
}

If not found anywhere, set not_found to true. Do not fabricate data.`;

export async function searchItem(
  item: WatchlistItem
): Promise<SearchResult | null> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const userMsg = `Search for: ${item.item}${item.size ? ` (size: ${item.size})` : ""}. Target discount: ${item.threshold}% or more off RRP. Search trusted retailers first, then broadly across any other retailer.`;

  try {
    const response = await client.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      tools: [{ type: "web_search_20250305", name: "web_search" } as never],
      messages: [{ role: "user", content: userMsg }],
    });

    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const clean = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return { ...parsed, checkedAt: new Date().toISOString() };
  } catch (e) {
    console.error("Search failed for", item.item, e);
    return null;
  }
}
