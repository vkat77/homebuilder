import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { PHASE_TEMPLATES } from "@/lib/utils/construction-phases";
import { z } from "zod";

const CreateProjectSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  style: z.string().optional(),
  squareFootage: z.number().optional(),
  totalBudget: z.number().optional(),
  jurisdiction: z.string().optional(),
  startDate: z.string().optional(),
  targetEndDate: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      phases: { select: { id: true, status: true } },
      expenses: { select: { amount: true } },
    },
  });
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const data = CreateProjectSchema.parse(body);

  const project = await prisma.project.create({
    data: {
      ...data,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      targetEndDate: data.targetEndDate ? new Date(data.targetEndDate) : undefined,
      phases: {
        create: PHASE_TEMPLATES.map((t) => ({
          name: t.name,
          sequence: t.sequence,
          tasks: {
            create: t.tasks.map((title) => ({ title })),
          },
        })),
      },
      ...(data.totalBudget
        ? {
            budget: {
              create: {
                totalAmount: data.totalBudget,
              },
            },
          }
        : {}),
    },
    include: { phases: true },
  });

  return NextResponse.json(project, { status: 201 });
}
