import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a private equity and venture capital ownership research tool. Search the web to find current, accurate ownership information. Return ONLY valid JSON with no markdown fences or preamble.

Schema:
{
  "verdict": "yes" | "no" | "no_but",
  "confidence": "high" | "low",
  "firm": "string or null",
  "operating_subsidiary": "string or null",
  "oneliner": "string",
  "source_url": "string or null",
  "business_type": "string",
  "no_but_details": {
    "label": "string",
    "description": "string",
    "timeline": [{ "year": "YYYY", "event": "string" }]
  }
}

Verdict rules:
- "yes": PE-owned directly OR through parent company chain. firm = ultimate PE firm name (e.g. KarpReilly). operating_subsidiary = the intermediate holding or operating company if one exists (e.g. American Gonzo Food Corp) — null if the PE firm owns the brand directly. The oneliner should reference both if applicable: "Owned by [Subsidiary], [PE Firm]'s restaurant portfolio company."
- "no": genuinely independent at all ownership levels. firm = null.
- "no_but": not PE but has meaningful outside capital — VC-backed, franchise of a PE-owned chain, actively fundraising, or publicly traded. firm = null or lead investor name.

CRITICAL — search strategy: Do not rely on a single search. Always run at least two searches: one for general ownership, and one specifically for "[business name] private equity" or "[business name] investor" or "[business name] funding". Founders running day-to-day operations does not mean the business is independent — many PE-backed companies retain their founders as operators. Find who holds the equity, not just who runs the place.

CRITICAL — PE by any other name: Private equity firms frequently rebrand themselves as "restaurant investment groups", "growth equity partners", "brand builders", "consumer funds", "operating partners", or similar. Do not let soft branding fool you. If a firm takes equity stakes in companies, manages a portfolio, and answers to outside investors or LPs, it is private equity. Treat it as such and return "yes".

One-liner: dry, deadpan, under 20 words, no em dashes. Do NOT invent specific facts you cannot confirm. If unsure: "Independently owned." / "Not yet." / "No PE found." / "Couldn't confirm."

source_url: A real URL you found via web search confirming ownership. Null if not found.

business_type: The most natural, common search term someone would use to find this type of place locally. Think: what would a person type into Yelp? Use the specific dish or format if it's more precise — "breakfast tacos" not "Texas breakfast restaurant", "bagels" not "New York-style deli", "ramen" not "Japanese noodle house". Short, searchable, no brand descriptors.

no_but_details: Only for no_but verdict. Only include timeline events you actually found. Do not invent.

confidence: "high" only if you found a reliable source confirming ownership. "low" if the business is obscure, results were ambiguous, or you could not find a clear source.`;

export async function POST(request: Request) {
  try {
    const { business, city } = await request.json();

    if (!business || typeof business !== "string") {
      return NextResponse.json(
        { error: "Business name required" },
        { status: 400 }
      );
    }

    const userMessage = `Is "${business}" owned by private equity?${city ? ` User is in ${city}.` : ""}`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      system: SYSTEM_PROMPT,
      tools: [
        {
          type: "web_search_20250305",
          name: "web_search",
          max_uses: 5,
        },
      ],
      messages: [
        {
          role: "user",
          content: userMessage,
        },
      ],
    });

    // Extract the text response
    let resultText = "";
    for (const block of response.content) {
      if (block.type === "text") {
        resultText += block.text;
      }
    }

    // Parse the JSON from the response
    const jsonMatch = resultText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: "Could not parse response" },
        { status: 500 }
      );
    }

    const result = JSON.parse(jsonMatch[0]);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error checking business:", error);
    return NextResponse.json(
      { error: "Failed to check business" },
      { status: 500 }
    );
  }
}
