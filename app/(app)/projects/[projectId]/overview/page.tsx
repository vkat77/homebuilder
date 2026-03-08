import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatCurrency,
  formatDate,
  PHASE_STATUS_LABELS,
} from "@/lib/utils/construction-phases";
import { Layers, DollarSign, Receipt, FileText, ArrowRight } from "lucide-react";

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      phases: { orderBy: { sequence: "asc" }, include: { tasks: true } },
      expenses: true,
      budget: { include: { allocations: true } },
      documents: { orderBy: { uploadedAt: "desc" }, take: 5 },
    },
  });

  if (!project) notFound();

  const totalSpent = project.expenses.reduce((s, e) => s + e.amount, 0);
  const remaining = project.totalBudget ? project.totalBudget - totalSpent : null;
  const completedPhases = project.phases.filter((p) => p.status === "COMPLETE").length;
  const activePhase = project.phases.find((p) => p.status === "IN_PROGRESS");
  const totalTasks = project.phases.flatMap((p) => p.tasks).length;
  const completedTasks = project.phases
    .flatMap((p) => p.tasks)
    .filter((t) => t.status === "DONE").length;

  const phaseStatusColors: Record<string, string> = {
    NOT_STARTED: "bg-gray-100 text-gray-600",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    COMPLETE: "bg-green-100 text-green-700",
    BLOCKED: "bg-red-100 text-red-700",
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          {project.address && (
            <p className="text-muted-foreground">{project.address}</p>
          )}
          <div className="flex gap-2 mt-1 text-sm text-muted-foreground">
            {project.style && <span>{project.style}</span>}
            {project.squareFootage && <span>· {project.squareFootage.toLocaleString()} sq ft</span>}
            {project.jurisdiction && <span>· {project.jurisdiction}</span>}
          </div>
        </div>
        <Badge className="text-sm">
          {project.status.charAt(0) + project.status.slice(1).toLowerCase()}
        </Badge>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Budget</p>
            <p className="text-xl font-bold">
              {project.totalBudget ? formatCurrency(project.totalBudget) : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Spent</p>
            <p className="text-xl font-bold">{formatCurrency(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Remaining</p>
            <p className={`text-xl font-bold ${remaining !== null && remaining < 0 ? "text-red-600" : ""}`}>
              {remaining !== null ? formatCurrency(remaining) : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Expenses</p>
            <p className="text-xl font-bold">{project.expenses.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Phase progress */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4" /> Phases
            </CardTitle>
            <Link
              href={`/projects/${projectId}/phases`}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              View all <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="mb-3">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">
                  {completedPhases} of {project.phases.length} complete
                </span>
                <span>{Math.round((completedPhases / Math.max(project.phases.length, 1)) * 100)}%</span>
              </div>
              <Progress value={(completedPhases / Math.max(project.phases.length, 1)) * 100} className="h-2" />
            </div>
            <div className="space-y-1.5">
              {project.phases.slice(0, 6).map((phase) => (
                <div key={phase.id} className="flex items-center justify-between text-sm">
                  <span>{phase.name}</span>
                  <Badge className={`text-xs ${phaseStatusColors[phase.status]}`}>
                    {PHASE_STATUS_LABELS[phase.status]}
                  </Badge>
                </div>
              ))}
              {project.phases.length > 6 && (
                <p className="text-xs text-muted-foreground pt-1">
                  +{project.phases.length - 6} more phases
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent expenses */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Receipt className="h-4 w-4" /> Recent Expenses
            </CardTitle>
            <Link
              href={`/projects/${projectId}/expenses`}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              View all <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </CardHeader>
          <CardContent>
            {project.expenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No expenses logged yet.</p>
            ) : (
              <div className="space-y-2">
                {project.expenses.slice(0, 5).map((expense) => (
                  <div key={expense.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium line-clamp-1">{expense.description}</p>
                      <p className="text-muted-foreground text-xs">{formatDate(expense.date)}</p>
                    </div>
                    <span className="font-medium shrink-0 ml-2">{formatCurrency(expense.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Documents */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" /> Plans & Documents
            </CardTitle>
            <Link
              href={`/projects/${projectId}/plans`}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              View all <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </CardHeader>
          <CardContent>
            {project.documents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {project.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between text-sm">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium hover:underline line-clamp-1"
                    >
                      {doc.name}
                    </a>
                    <span className="text-xs text-muted-foreground shrink-0 ml-2">
                      {doc.type.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick stats */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Budget Snapshot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {project.totalBudget && (
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Budget used</span>
                  <span>{Math.round((totalSpent / project.totalBudget) * 100)}%</span>
                </div>
                <Progress
                  value={Math.min((totalSpent / project.totalBudget) * 100, 100)}
                  className="h-2"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-sm pt-1">
              {project.startDate && (
                <div>
                  <p className="text-muted-foreground">Start</p>
                  <p className="font-medium">{formatDate(project.startDate)}</p>
                </div>
              )}
              {project.targetEndDate && (
                <div>
                  <p className="text-muted-foreground">Target End</p>
                  <p className="font-medium">{formatDate(project.targetEndDate)}</p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground">Tasks</p>
                <p className="font-medium">{completedTasks}/{totalTasks} done</p>
              </div>
              {activePhase && (
                <div>
                  <p className="text-muted-foreground">Active Phase</p>
                  <p className="font-medium">{activePhase.name}</p>
                </div>
              )}
            </div>
            <Link
              href={`/projects/${projectId}/budget`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full justify-center")}
            >
              View Full Budget
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
