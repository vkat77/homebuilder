import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const { phaseId, ...data } = await req.json();

  const phase = await prisma.phase.update({
    where: { id: phaseId, projectId },
    data: {
      ...data,
      estimatedStartDate: data.estimatedStartDate ? new Date(data.estimatedStartDate) : undefined,
      estimatedEndDate: data.estimatedEndDate ? new Date(data.estimatedEndDate) : undefined,
      actualStartDate: data.actualStartDate ? new Date(data.actualStartDate) : undefined,
      actualEndDate: data.actualEndDate ? new Date(data.actualEndDate) : undefined,
    },
  });
  return NextResponse.json(phase);
}
