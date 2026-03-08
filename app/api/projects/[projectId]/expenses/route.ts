import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const body = await req.json();

  // Handle bulk import (array) or single expense
  if (Array.isArray(body)) {
    const expenses = await prisma.expense.createMany({
      data: body.map((e: any) => ({
        ...e,
        projectId,
        date: new Date(e.date),
      })),
    });
    return NextResponse.json(expenses, { status: 201 });
  }

  const expense = await prisma.expense.create({
    data: {
      ...body,
      projectId,
      date: new Date(body.date),
    },
  });
  return NextResponse.json(expense, { status: 201 });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const { expenseId, ...data } = await req.json();
  const expense = await prisma.expense.update({
    where: { id: expenseId, projectId },
    data: { ...data, date: data.date ? new Date(data.date) : undefined },
  });
  return NextResponse.json(expense);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const { expenseId } = await req.json();
  await prisma.expense.delete({ where: { id: expenseId, projectId } });
  return NextResponse.json({ ok: true });
}
