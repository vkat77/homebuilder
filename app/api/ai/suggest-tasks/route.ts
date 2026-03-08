import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY not configured" }, { status: 503 });
  }

  const { phaseName, projectContext } = await req.json();

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a construction project advisor. For the "${phaseName}" phase of a residential construction project, suggest specific tasks.

Project context: ${JSON.stringify(projectContext)}

Return a JSON array of task objects:
[{
  "title": string,
  "description": string or null,
  "estimatedCost": number or null,
  "contractor": string or null (trade, e.g. "General Contractor", "Electrician")
}]

Be specific and practical. Return ONLY valid JSON.`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const tasks = JSON.parse(text);
    return NextResponse.json({ tasks });
  } catch {
    return NextResponse.json({ error: "Failed to parse AI response" }, { status: 500 });
  }
}
