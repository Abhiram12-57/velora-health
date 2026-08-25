import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MedicalDocument } from "@/types/medical-record";

interface DocumentCardProps {
  document: MedicalDocument;
}

export function DocumentCard({ document }: Readonly<DocumentCardProps>) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  return (
    <Card className="border-border/70 bg-card/80" role="article" aria-label={`${document.original_filename} document`}>
      <CardHeader>
        <CardTitle>{document.original_filename}</CardTitle>
        <CardDescription>
          {document.document_category} • {formatDate(document.upload_date)} • {formatFileSize(document.file_size)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        {document.description && <p>{document.description}</p>}
        {document.ai_summary && (
          <div className="rounded bg-blue-50 dark:bg-blue-950 p-3 text-blue-900 dark:text-blue-100">
            <p className="font-semibold text-xs mb-1">Summary:</p>
            <p className="text-xs">{document.ai_summary}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
