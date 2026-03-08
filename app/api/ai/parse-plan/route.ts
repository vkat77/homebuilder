import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "fs/promises";
import path from "path";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Accepts a document URL (uploaded PDF path) and extracts project metadata from the plans
export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 503 });
  }

  const { documentUrl, projectId } = await req.json();

  // Read the file from local storage
  const filePath = path.join(process.cwd(), "public", documentUrl);
  const fileBuffer = await readFile(filePath);
  const base64 = fileBuffer.toString("base64");

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: base64,
            },
          },
          {
            type: "text",
            text: `Analyze this architectural plan PDF for a residential construction project.

Extract and return a JSON object with:
{
  "squareFootage": number or null,
  "style": string (e.g. "Ranch", "Two-Story Colonial", "Modern Farmhouse") or null,
  "bedrooms": number or null,
  "bathrooms": number or null,
  "stories": number or null,
  "garageSpaces": number or null,
  "keyFeatures": string[] (notable features like "open floor plan", "vaulted ceilings", "mudroom"),
  "rooms": [{ "name": string, "approximateSqFt": number or null }],
  "summary": string (2-3 sentence description of the home)
}

Return ONLY valid JSON, no other text.`,
          },
        ],
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const planData = JSON.parse(text);
    return NextResponse.json({ planData });
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response", raw: text }, { status: 500 });
  }
}
