import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  await params; // ensure projectId context
  const body = await req.json();
  const task = await prisma.task.create({
    data: {
      ...body,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
    },
  });
  return NextResponse.json(task, { status: 201 });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  await params;
  const { taskId, ...data } = await req.json();
  const task = await prisma.task.update({
    where: { id: taskId },
    data: {
      ...data,
      completedAt: data.status === "DONE" ? new Date() : data.completedAt,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
    },
  });
  return NextResponse.json(task);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  await params;
  const { taskId } = await req.json();
  await prisma.task.delete({ where: { id: taskId } });
  return NextResponse.json({ ok: true });
}
