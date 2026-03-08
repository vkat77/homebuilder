import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const formData = await req.formData();
  const file = formData.get("file") as File;
  const type = formData.get("type") as string;
  const name = formData.get("name") as string || file.name;

  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), "public", "uploads", projectId);
  await mkdir(uploadDir, { recursive: true });

  const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const filepath = path.join(uploadDir, filename);
  await writeFile(filepath, buffer);

  const url = `/uploads/${projectId}/${filename}`;

  const document = await prisma.document.create({
    data: {
      projectId,
      name,
      type: type as any,
      url,
      mimeType: file.type,
      sizeBytes: file.size,
    },
  });

  return NextResponse.json(document, { status: 201 });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const documents = await prisma.document.findMany({
    where: { projectId },
    orderBy: { uploadedAt: "desc" },
  });
  return NextResponse.json(documents);
}
