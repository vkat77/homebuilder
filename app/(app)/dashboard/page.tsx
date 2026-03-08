import Link from "next/link";
import { prisma } from "@/lib/db/client";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, HardHat } from "lucide-react";
import { formatCurrency } from "@/lib/utils/construction-phases";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      phases: { select: { status: true } },
      expenses: { select: { amount: true } },
    },
  });

  const statusColors: Record<string, string> = {
    PLANNING: "bg-blue-100 text-blue-800",
    ACTIVE: "bg-green-100 text-green-800",
    PAUSED: "bg-yellow-100 text-yellow-800",
    COMPLETE: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground">Manage your home construction projects</p>
        </div>
        <Link href="/projects/new" className={cn(buttonVariants())}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-20">
          <HardHat className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-lg font-medium mb-2">No projects yet</h2>
          <p className="text-muted-foreground mb-6">Create your first project to get started.</p>
          <Link href="/projects/new" className={cn(buttonVariants())}>
            <Plus className="h-4 w-4 mr-2" />
            Create Project
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const totalSpent = project.expenses.reduce((s, e) => s + e.amount, 0);
            const completedPhases = project.phases.filter((p) => p.status === "COMPLETE").length;
            const totalPhases = project.phases.length;

            return (
              <Link key={project.id} href={`/projects/${project.id}/overview`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{project.name}</CardTitle>
                      <Badge className={statusColors[project.status]}>
                        {project.status.charAt(0) + project.status.slice(1).toLowerCase()}
                      </Badge>
                    </div>
                    {project.address && (
                      <p className="text-sm text-muted-foreground">{project.address}</p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Budget</p>
                        <p className="font-medium">
                          {project.totalBudget ? formatCurrency(project.totalBudget) : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Spent</p>
                        <p className="font-medium">{formatCurrency(totalSpent)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Phases</p>
                        <p className="font-medium">
                          {completedPhases}/{totalPhases}
                        </p>
                      </div>
                    </div>
                    {totalPhases > 0 && (
                      <div className="mt-3">
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-orange-500 rounded-full"
                            style={{ width: `${(completedPhases / totalPhases) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
