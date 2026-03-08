import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  formatCurrency,
  BUDGET_CATEGORY_LABELS,
  PHASE_STATUS_LABELS,
} from "@/lib/utils/construction-phases";

export default async function BudgetPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      phases: {
        orderBy: { sequence: "asc" },
        include: {
          expenses: true,
          allocations: true,
        },
      },
      expenses: true,
      budget: { include: { allocations: true } },
    },
  });

  if (!project) notFound();

  const totalSpent = project.expenses.reduce((s, e) => s + e.amount, 0);
  const totalBudget = project.totalBudget || 0;
  const remaining = totalBudget - totalSpent;
  const pct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  // Expenses by category
  const byCategory = project.expenses.reduce(
    (acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }),
    {} as Record<string, number>
  );

  // Expenses by phase
  const phaseData = project.phases.map((phase) => {
    const phaseSpent = phase.expenses.reduce((s, e) => s + e.amount, 0);
    const phaseEstimated = phase.estimatedCost || 0;
    return { ...phase, spent: phaseSpent, estimated: phaseEstimated };
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Budget</h1>
        <p className="text-muted-foreground">Financial overview for {project.name}</p>
      </div>

      {/* Top summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Budget</p>
            <p className="text-2xl font-bold">{totalBudget ? formatCurrency(totalBudget) : "—"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold">{formatCurrency(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Remaining</p>
            <p className={`text-2xl font-bold ${remaining < 0 ? "text-red-600" : "text-green-600"}`}>
              {totalBudget ? formatCurrency(remaining) : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {totalBudget > 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Budget used: {Math.round(pct)}%</span>
              <span>{formatCurrency(totalSpent)} of {formatCurrency(totalBudget)}</span>
            </div>
            <Progress value={pct} className="h-3" />
          </CardContent>
        </Card>
      )}

      {/* Spending by phase */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Spending by Phase</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phase</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Estimated</TableHead>
                <TableHead className="text-right">Actual</TableHead>
                <TableHead className="text-right">Variance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {phaseData.map((phase) => {
                const variance = phase.estimated
                  ? phase.spent - phase.estimated
                  : null;
                return (
                  <TableRow key={phase.id}>
                    <TableCell className="font-medium">{phase.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {PHASE_STATUS_LABELS[phase.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {phase.estimated ? formatCurrency(phase.estimated) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {phase.spent > 0 ? formatCurrency(phase.spent) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {variance !== null ? (
                        <span className={variance > 0 ? "text-red-600" : "text-green-600"}>
                          {variance > 0 ? "+" : ""}
                          {formatCurrency(variance)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              <TableRow className="font-medium border-t-2">
                <TableCell colSpan={2}>Total</TableCell>
                <TableCell className="text-right">
                  {totalBudget ? formatCurrency(totalBudget) : "—"}
                </TableCell>
                <TableCell className="text-right">{formatCurrency(totalSpent)}</TableCell>
                <TableCell className="text-right">
                  {totalBudget ? (
                    <span className={remaining < 0 ? "text-red-600" : "text-green-600"}>
                      {remaining >= 0 ? "-" : "+"}
                      {formatCurrency(Math.abs(remaining))}
                    </span>
                  ) : (
                    "—"
                  )}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Spending by category */}
      {Object.keys(byCategory).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(byCategory)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, amount]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{BUDGET_CATEGORY_LABELS[cat] || cat}</span>
                      <span className="font-medium">{formatCurrency(amount)}</span>
                    </div>
                    {totalSpent > 0 && (
                      <Progress
                        value={(amount / totalSpent) * 100}
                        className="h-1.5"
                      />
                    )}
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
