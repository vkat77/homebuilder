"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ChevronDown, ChevronRight, Plus, Sparkles, Check, X } from "lucide-react";
import {
  PHASE_STATUS_LABELS,
  TASK_STATUS_LABELS,
  formatCurrency,
} from "@/lib/utils/construction-phases";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  contractor: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  aiSuggested: boolean;
};

type Phase = {
  id: string;
  name: string;
  sequence: number;
  status: string;
  estimatedCost: number | null;
  tasks: Task[];
};

const PHASE_STATUS_OPTIONS = ["NOT_STARTED", "IN_PROGRESS", "COMPLETE", "BLOCKED"];
const TASK_STATUS_OPTIONS = ["TODO", "IN_PROGRESS", "DONE", "BLOCKED"];

const statusColors: Record<string, string> = {
  NOT_STARTED: "bg-gray-100 text-gray-600",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  COMPLETE: "bg-green-100 text-green-700",
  BLOCKED: "bg-red-100 text-red-700",
};

export default function PhasesPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [phases, setPhases] = useState<Phase[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [newTaskTitle, setNewTaskTitle] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/projects/${projectId}`)
      .then((r) => r.json())
      .then((p) => {
        setPhases(p.phases || []);
        // Expand in-progress phase by default
        const active = p.phases?.find((ph: Phase) => ph.status === "IN_PROGRESS");
        if (active) setExpanded(new Set([active.id]));
      });
  }, [projectId]);

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function updatePhaseStatus(phaseId: string, status: string) {
    await fetch(`/api/projects/${projectId}/phases`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phaseId, status }),
    });
    setPhases((prev) =>
      prev.map((p) => (p.id === phaseId ? { ...p, status } : p))
    );
  }

  async function updateTaskStatus(phaseId: string, taskId: string, status: string) {
    await fetch(`/api/projects/${projectId}/tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, status }),
    });
    setPhases((prev) =>
      prev.map((p) =>
        p.id === phaseId
          ? { ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) }
          : p
      )
    );
  }

  async function addTask(phaseId: string) {
    const title = newTaskTitle[phaseId]?.trim();
    if (!title) return;
    const res = await fetch(`/api/projects/${projectId}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phaseId, title }),
    });
    const task = await res.json();
    setPhases((prev) =>
      prev.map((p) => (p.id === phaseId ? { ...p, tasks: [...p.tasks, task] } : p))
    );
    setNewTaskTitle((prev) => ({ ...prev, [phaseId]: "" }));
  }

  async function suggestTasks(phase: Phase) {
    setAiLoading(phase.id);
    try {
      const res = await fetch("/api/ai/suggest-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phaseName: phase.name,
          projectContext: { existingTasks: phase.tasks.map((t) => t.title) },
        }),
      });
      const { tasks } = await res.json();

      for (const t of tasks) {
        const r = await fetch(`/api/projects/${projectId}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phaseId: phase.id,
            title: t.title,
            description: t.description,
            estimatedCost: t.estimatedCost,
            contractor: t.contractor,
            aiSuggested: true,
          }),
        });
        const task = await r.json();
        setPhases((prev) =>
          prev.map((p) => (p.id === phase.id ? { ...p, tasks: [...p.tasks, task] } : p))
        );
      }
    } finally {
      setAiLoading(null);
    }
  }

  async function deleteTask(phaseId: string, taskId: string) {
    await fetch(`/api/projects/${projectId}/tasks`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId }),
    });
    setPhases((prev) =>
      prev.map((p) =>
        p.id === phaseId ? { ...p, tasks: p.tasks.filter((t) => t.id !== taskId) } : p
      )
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-3">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Phases & Tasks</h1>
        <p className="text-muted-foreground">Track progress through each construction phase</p>
      </div>

      {phases.map((phase) => {
        const isExpanded = expanded.has(phase.id);
        const doneTasks = phase.tasks.filter((t) => t.status === "DONE").length;

        return (
          <Card key={phase.id}>
            <CardHeader
              className="pb-2 cursor-pointer"
              onClick={() => toggleExpanded(phase.id)}
            >
              <div className="flex items-center gap-3">
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className="text-xs text-muted-foreground w-5 shrink-0">
                  {phase.sequence}
                </span>
                <CardTitle className="text-base flex-1">{phase.name}</CardTitle>
                <span className="text-xs text-muted-foreground">
                  {doneTasks}/{phase.tasks.length} tasks
                </span>
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={phase.status}
                    onValueChange={(v) => v && updatePhaseStatus(phase.id, v)}
                  >
                    <SelectTrigger className="w-36 h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PHASE_STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s} className="text-xs">
                          {PHASE_STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>

            {isExpanded && (
              <CardContent className="pt-0">
                <div className="space-y-1 mb-3">
                  {phase.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-muted/50 group"
                    >
                      <button
                        onClick={() =>
                          updateTaskStatus(
                            phase.id,
                            task.id,
                            task.status === "DONE" ? "TODO" : "DONE"
                          )
                        }
                        className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                          task.status === "DONE"
                            ? "bg-green-500 border-green-500"
                            : "border-gray-300"
                        }`}
                      >
                        {task.status === "DONE" && <Check className="h-3 w-3 text-white" />}
                      </button>

                      <span
                        className={`flex-1 text-sm ${
                          task.status === "DONE" ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {task.title}
                        {task.aiSuggested && (
                          <Sparkles className="h-3 w-3 inline ml-1 text-purple-400" />
                        )}
                      </span>

                      {task.contractor && (
                        <span className="text-xs text-muted-foreground">{task.contractor}</span>
                      )}
                      {task.estimatedCost && (
                        <span className="text-xs text-muted-foreground">
                          {formatCurrency(task.estimatedCost)}
                        </span>
                      )}

                      <Select
                        value={task.status}
                        onValueChange={(v) => v && updateTaskStatus(phase.id, task.id, v)}
                      >
                        <SelectTrigger className="w-28 h-6 text-xs opacity-0 group-hover:opacity-100">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TASK_STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s} className="text-xs">
                              {TASK_STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <button
                        onClick={() => deleteTask(phase.id, task.id)}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t">
                  <Input
                    placeholder="Add task..."
                    value={newTaskTitle[phase.id] || ""}
                    onChange={(e) =>
                      setNewTaskTitle((prev) => ({ ...prev, [phase.id]: e.target.value }))
                    }
                    onKeyDown={(e) => e.key === "Enter" && addTask(phase.id)}
                    className="h-8 text-sm"
                  />
                  <Button size="sm" variant="outline" onClick={() => addTask(phase.id)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => suggestTasks(phase)}
                    disabled={aiLoading === phase.id}
                    title="AI-suggest tasks"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    {aiLoading === phase.id ? "..." : "AI"}
                  </Button>
                </div>
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
