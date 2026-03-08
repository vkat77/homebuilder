"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Upload, Sparkles, Trash2 } from "lucide-react";
import { formatCurrency, formatDate, BUDGET_CATEGORY_LABELS } from "@/lib/utils/construction-phases";

type Expense = {
  id: string;
  description: string;
  amount: number;
  date: string;
  vendor: string | null;
  category: string;
  paymentMethod: string | null;
  invoiceNumber: string | null;
  phaseId: string | null;
  importedFrom: string | null;
};

type Phase = { id: string; name: string };

const CATEGORIES = Object.entries(BUDGET_CATEGORY_LABELS);

const EMPTY_FORM = {
  description: "",
  amount: "",
  date: new Date().toISOString().split("T")[0],
  vendor: "",
  category: "MATERIALS",
  paymentMethod: "",
  invoiceNumber: "",
  phaseId: "",
};

export default function ExpensesPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);
  const [csvLoading, setCsvLoading] = useState(false);
  const [aiReview, setAiReview] = useState<any[]>([]);
  const [aiReviewOpen, setAiReviewOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/projects/${projectId}`)
      .then((r) => r.json())
      .then((p) => {
        setExpenses(p.expenses || []);
        setPhases(p.phases || []);
      });
  }, [projectId]);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/projects/${projectId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        amount: Number(form.amount),
        phaseId: form.phaseId || null,
        vendor: form.vendor || null,
        paymentMethod: form.paymentMethod || null,
        invoiceNumber: form.invoiceNumber || null,
      }),
    });
    const expense = await res.json();
    setExpenses((prev) => [expense, ...prev]);
    setForm(EMPTY_FORM);
    setOpen(false);
  }

  async function deleteExpense(id: string) {
    await fetch(`/api/projects/${projectId}/expenses`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenseId: id }),
    });
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvLoading(true);
    const text = await file.text();

    const res = await fetch("/api/ai/parse-expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv: text }),
    });
    const { expenses: parsed, error } = await res.json();

    if (error) {
      alert("Failed to parse CSV: " + error);
      setCsvLoading(false);
      return;
    }

    setAiReview(parsed);
    setAiReviewOpen(true);
    setCsvLoading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function confirmImport(selected: any[]) {
    const res = await fetch(`/api/projects/${projectId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        selected.map((e) => ({
          ...e,
          importedFrom: "google_sheets_csv",
          phaseId: null,
        }))
      ),
    });
    // Refresh
    const proj = await fetch(`/api/projects/${projectId}`).then((r) => r.json());
    setExpenses(proj.expenses || []);
    setAiReviewOpen(false);
    setAiReview([]);
  }

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = expenses.reduce(
    (acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }),
    {} as Record<string, number>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">
            Total: <strong>{formatCurrency(total)}</strong> across {expenses.length} entries
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            disabled={csvLoading}
          >
            <Upload className="h-4 w-4 mr-2" />
            {csvLoading ? "Parsing..." : "Import Google Sheets CSV"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCsvUpload}
          />

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Expense
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Expense</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddExpense} className="space-y-3">
                <div>
                  <Label>Description *</Label>
                  <Input value={form.description} onChange={set("description")} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Amount ($) *</Label>
                    <Input type="number" step="0.01" value={form.amount} onChange={set("amount")} required />
                  </div>
                  <div>
                    <Label>Date *</Label>
                    <Input type="date" value={form.date} onChange={set("date")} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(v) => setForm((f) => ({ ...f, category: v ?? "OTHER" }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Phase</Label>
                    <Select
                      value={form.phaseId}
                      onValueChange={(v) => setForm((f) => ({ ...f, phaseId: v ?? "" }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select phase" />
                      </SelectTrigger>
                      <SelectContent>
                        {phases.map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Vendor</Label>
                    <Input value={form.vendor} onChange={set("vendor")} />
                  </div>
                  <div>
                    <Label>Invoice #</Label>
                    <Input value={form.invoiceNumber} onChange={set("invoiceNumber")} />
                  </div>
                </div>
                <div>
                  <Label>Payment Method</Label>
                  <Input value={form.paymentMethod} onChange={set("paymentMethod")} placeholder="Check, ACH, Credit Card..." />
                </div>
                <Button type="submit" className="w-full">Add Expense</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Category breakdown */}
      {Object.keys(byCategory).length > 0 && (
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
          {Object.entries(byCategory).map(([cat, amount]) => (
            <Card key={cat} className="text-center">
              <CardContent className="pt-3 pb-3">
                <p className="text-xs text-muted-foreground">{BUDGET_CATEGORY_LABELS[cat] || cat}</p>
                <p className="font-semibold text-sm">{formatCurrency(amount)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Expense table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Phase</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No expenses yet. Add one or import from Google Sheets.
                  </TableCell>
                </TableRow>
              ) : (
                expenses.map((expense) => {
                  const phase = phases.find((p) => p.id === expense.phaseId);
                  return (
                    <TableRow key={expense.id}>
                      <TableCell className="font-medium">{expense.description}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(expense.date)}</TableCell>
                      <TableCell className="text-muted-foreground">{expense.vendor || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {BUDGET_CATEGORY_LABELS[expense.category] || expense.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {phase?.name || "—"}
                        {expense.importedFrom && (
                          <span className="ml-1 text-xs text-purple-500">(imported)</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(expense.amount)}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => deleteExpense(expense.id)}
                          className="text-muted-foreground hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* AI Review Dialog */}
      <Dialog open={aiReviewOpen} onOpenChange={setAiReviewOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              Review Parsed Expenses ({aiReview.length} rows)
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground mb-3">
            Claude parsed your CSV. Review and confirm to import.
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {aiReview.map((e, i) => (
                <TableRow key={i}>
                  <TableCell>{e.description}</TableCell>
                  <TableCell>{e.date}</TableCell>
                  <TableCell>{e.vendor || "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {BUDGET_CATEGORY_LABELS[e.category] || e.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(e.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setAiReviewOpen(false)}>Cancel</Button>
            <Button onClick={() => confirmImport(aiReview)}>
              Import {aiReview.length} expenses
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
