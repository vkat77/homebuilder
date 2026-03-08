import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Accepts a raw CSV string (from Google Sheets export) and returns structured expense rows
export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 503 });
  }

  const { csv } = await req.json();

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `You are parsing a Google Sheets expense export for a home construction project.

Convert this CSV data into a JSON array of expense objects. Map columns intelligently — column names may vary.

For each row, output:
{
  "description": string,
  "amount": number (positive),
  "date": "YYYY-MM-DD",
  "vendor": string or null,
  "category": one of: LABOR | MATERIALS | PERMITS | DESIGN | CONTINGENCY | FINANCING | LAND | UTILITIES | OTHER,
  "paymentMethod": string or null,
  "invoiceNumber": string or null,
  "notes": string or null
}

Skip header rows and empty rows. Infer category from description if not explicit.

CSV data:
\`\`\`
${csv}
\`\`\`

Return ONLY a valid JSON array, no other text.`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const expenses = JSON.parse(text);
    return NextResponse.json({ expenses });
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response", raw: text }, { status: 500 });
  }
}
