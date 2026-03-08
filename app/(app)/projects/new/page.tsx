"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const HOME_STYLES = [
  "Ranch",
  "Two-Story Traditional",
  "Colonial",
  "Craftsman",
  "Modern Farmhouse",
  "Contemporary",
  "Tudor",
  "Mediterranean",
  "Cape Cod",
  "Cottage",
  "Other",
];

export default function NewProjectPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    style: "",
    squareFootage: "",
    totalBudget: "",
    jurisdiction: "",
    startDate: "",
    targetEndDate: "",
    notes: "",
  });

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        squareFootage: form.squareFootage ? Number(form.squareFootage) : undefined,
        totalBudget: form.totalBudget ? Number(form.totalBudget) : undefined,
        style: form.style || undefined,
        startDate: form.startDate || undefined,
        targetEndDate: form.targetEndDate || undefined,
      }),
    });
    const project = await res.json();
    router.push(`/projects/${project.id}/overview`);
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">New Project</h1>
        <p className="text-muted-foreground">
          Set up your home construction project. Standard construction phases will be created
          automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
            <CardDescription>Basic information about your build</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Project Name *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={set("name")}
                placeholder="e.g. Main Street New Build"
                required
              />
            </div>

            <div>
              <Label htmlFor="address">Property Address</Label>
              <Input
                id="address"
                value={form.address}
                onChange={set("address")}
                placeholder="123 Main St, City, State 00000"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="style">Home Style</Label>
                <Select
                  value={form.style}
                  onValueChange={(v) => setForm((f) => ({ ...f, style: v ?? "" }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    {HOME_STYLES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="squareFootage">Square Footage</Label>
                <Input
                  id="squareFootage"
                  type="number"
                  value={form.squareFootage}
                  onChange={set("squareFootage")}
                  placeholder="2,400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="totalBudget">Total Budget ($)</Label>
                <Input
                  id="totalBudget"
                  type="number"
                  value={form.totalBudget}
                  onChange={set("totalBudget")}
                  placeholder="450,000"
                />
              </div>
              <div>
                <Label htmlFor="jurisdiction">Jurisdiction</Label>
                <Input
                  id="jurisdiction"
                  value={form.jurisdiction}
                  onChange={set("jurisdiction")}
                  placeholder="e.g. Austin, TX"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={set("startDate")}
                />
              </div>
              <div>
                <Label htmlFor="targetEndDate">Target Completion</Label>
                <Input
                  id="targetEndDate"
                  type="date"
                  value={form.targetEndDate}
                  onChange={set("targetEndDate")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={set("notes")}
                placeholder="Any additional details about your project..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 mt-4">
          <Button type="button" variant="outline" onClick={() => router.push("/dashboard")}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Project"}
          </Button>
        </div>
      </form>
    </div>
  );
}
