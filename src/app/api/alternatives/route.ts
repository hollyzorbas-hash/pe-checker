import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a local independent business recommender. Search the web to find real, currently operating, genuinely independent (non-chain, non-PE, non-VC) local alternatives. Return ONLY valid JSON, no markdown.

{
  "alternatives": [
    { "name": "string", "description": "string", "website": "string or null", "address": "string or null" }
  ]
}

Rules:
- Only include businesses confirmed to exist and be independent
- Do not invent businesses, details, addresses, or URLs
- If you cannot find confident results, return fewer items or empty array
- Description: one sentence, what it is and what makes it worth visiting
- website: their actual website URL if found, otherwise null
- address: full street address if found (used to build a Google Maps link), otherwise null`;

export async function POST(request: Request) {
  try {
    const { businessType, businessName, city } = await request.json();

    if (!businessType || !city) {
      return NextResponse.json(
        { error: "Business type and city required" },
        { status: 400 }
      );
    }

    const userMessage = `Find 2-3 independent, non-chain ${businessType} alternatives to "${businessName}" in ${city}.`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: SYSTEM_PROMPT,
      tools: [
        {
          type: "web_search_20250305",
          name: "web_search",
          max_uses: 3,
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
      return NextResponse.json({ alternatives: [] });
    }

    const result = JSON.parse(jsonMatch[0]);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error finding alternatives:", error);
    return NextResponse.json({ alternatives: [] });
  }
}
