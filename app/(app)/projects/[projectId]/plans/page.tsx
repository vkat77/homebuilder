"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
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
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, Sparkles, ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Document = {
  id: string;
  name: string;
  type: string;
  url: string;
  mimeType: string | null;
  sizeBytes: number | null;
  aiParsed: boolean;
  aiSummary: string | null;
  uploadedAt: string;
};

const DOC_TYPES = [
  { value: "ARCHITECTURAL_PLAN", label: "Architectural Plan" },
  { value: "FEATURE_SELECTION", label: "Feature Selection" },
  { value: "PERMIT", label: "Permit" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INSPECTION", label: "Inspection Report" },
  { value: "RECEIPT", label: "Receipt" },
  { value: "OTHER", label: "Other" },
];

const TYPE_COLORS: Record<string, string> = {
  ARCHITECTURAL_PLAN: "bg-blue-100 text-blue-700",
  FEATURE_SELECTION: "bg-purple-100 text-purple-700",
  PERMIT: "bg-yellow-100 text-yellow-700",
  CONTRACT: "bg-green-100 text-green-700",
  INSPECTION: "bg-orange-100 text-orange-700",
  RECEIPT: "bg-gray-100 text-gray-700",
  OTHER: "bg-gray-100 text-gray-600",
};

export default function PlansPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState("ARCHITECTURAL_PLAN");
  const [docName, setDocName] = useState("");
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{ docId: string; data: any } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/projects/${projectId}/documents`)
      .then((r) => r.json())
      .then(setDocuments);
  }, [projectId]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("type", docType);
    fd.append("name", docName || file.name);

    const res = await fetch(`/api/projects/${projectId}/documents`, {
      method: "POST",
      body: fd,
    });
    const doc = await res.json();
    setDocuments((prev) => [doc, ...prev]);
    setDocName("");
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function parsePlan(doc: Document) {
    setAiLoading(doc.id);
    try {
      const res = await fetch("/api/ai/parse-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentUrl: doc.url, projectId }),
      });
      const { planData, error } = await res.json();
      if (error) {
        alert("Parse failed: " + error);
        return;
      }
      setAiResult({ docId: doc.id, data: planData });
    } finally {
      setAiLoading(null);
    }
  }

  function formatBytes(bytes: number | null) {
    if (!bytes) return "";
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Plans & Documents</h1>
        <p className="text-muted-foreground">
          Upload architectural plans, permits, contracts, and feature selections
        </p>
      </div>

      {/* Upload area */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-40">
              <Label className="text-xs text-muted-foreground">Document Name</Label>
              <Input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g. Floor Plan Rev 3"
                className="h-8 text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Type</Label>
              <Select value={docType} onValueChange={(v) => v && setDocType(v)}>
                <SelectTrigger className="h-8 w-44 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOC_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value} className="text-sm">
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                size="sm"
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? "Uploading..." : "Upload File"}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.dwg"
                className="hidden"
                onChange={handleUpload}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Document grid */}
      {documents.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p>No documents yet. Upload your architectural plans to get started.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {documents.map((doc) => (
            <Card key={doc.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <FileText className="h-8 w-8 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{doc.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className={`text-xs ${TYPE_COLORS[doc.type]}`}>
                        {DOC_TYPES.find((t) => t.value === doc.type)?.label || doc.type}
                      </Badge>
                      {doc.sizeBytes && (
                        <span className="text-xs text-muted-foreground">
                          {formatBytes(doc.sizeBytes)}
                        </span>
                      )}
                    </div>

                    {doc.aiSummary && (
                      <p className="text-xs text-muted-foreground mt-2 line-clamp-3">
                        {doc.aiSummary}
                      </p>
                    )}

                    <div className="flex gap-2 mt-3">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-7 text-xs")}
                      >
                        <ExternalLink className="h-3 w-3 mr-1" />
                        View
                      </a>

                      {doc.type === "ARCHITECTURAL_PLAN" && doc.mimeType === "application/pdf" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => parsePlan(doc)}
                          disabled={aiLoading === doc.id}
                        >
                          <Sparkles className="h-3 w-3 mr-1 text-purple-500" />
                          {aiLoading === doc.id ? "Parsing..." : "AI Parse"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* AI parse result */}
      {aiResult && (
        <Dialog open={!!aiResult} onOpenChange={() => setAiResult(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-500" />
                Extracted from Architectural Plan
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              {aiResult.data.summary && (
                <p className="text-muted-foreground italic">{aiResult.data.summary}</p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {aiResult.data.squareFootage && (
                  <div>
                    <p className="text-xs text-muted-foreground">Square Footage</p>
                    <p className="font-medium">{aiResult.data.squareFootage.toLocaleString()} sq ft</p>
                  </div>
                )}
                {aiResult.data.style && (
                  <div>
                    <p className="text-xs text-muted-foreground">Style</p>
                    <p className="font-medium">{aiResult.data.style}</p>
                  </div>
                )}
                {aiResult.data.bedrooms && (
                  <div>
                    <p className="text-xs text-muted-foreground">Bedrooms</p>
                    <p className="font-medium">{aiResult.data.bedrooms}</p>
                  </div>
                )}
                {aiResult.data.bathrooms && (
                  <div>
                    <p className="text-xs text-muted-foreground">Bathrooms</p>
                    <p className="font-medium">{aiResult.data.bathrooms}</p>
                  </div>
                )}
                {aiResult.data.stories && (
                  <div>
                    <p className="text-xs text-muted-foreground">Stories</p>
                    <p className="font-medium">{aiResult.data.stories}</p>
                  </div>
                )}
                {aiResult.data.garageSpaces && (
                  <div>
                    <p className="text-xs text-muted-foreground">Garage</p>
                    <p className="font-medium">{aiResult.data.garageSpaces}-car</p>
                  </div>
                )}
              </div>
              {aiResult.data.keyFeatures?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Key Features</p>
                  <div className="flex flex-wrap gap-1">
                    {aiResult.data.keyFeatures.map((f: string) => (
                      <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {aiResult.data.rooms?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Rooms</p>
                  <div className="grid grid-cols-2 gap-1">
                    {aiResult.data.rooms.map((r: any) => (
                      <div key={r.name} className="text-xs flex justify-between">
                        <span>{r.name}</span>
                        {r.approximateSqFt && (
                          <span className="text-muted-foreground">{r.approximateSqFt} sq ft</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <Button onClick={() => setAiResult(null)} variant="outline" className="w-full">Close</Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
