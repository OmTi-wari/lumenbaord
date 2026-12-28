import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deliverFile, type ExportFile } from "@/lib/board/export";

interface ExportDialogProps {
  file: ExportFile | null;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}

/** Shows the finished file before it is saved. */
export function ExportDialog({ file, onClose, onCloseAutoFocus }: ExportDialogProps) {
  const [picture, setPicture] = useState<string | null>(null);

  useEffect(() => {
    if (file?.format !== "picture") return;
    const url = URL.createObjectURL(file.blob);
    setPicture(url);
    return () => {
      URL.revokeObjectURL(url);
      setPicture(null);
    };
  }, [file]);

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-dvh grid-cols-[minmax(0,1fr)] overflow-y-auto"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader className="text-left">
          <DialogTitle>Export preview</DialogTitle>
          <DialogDescription className="wrap-anywhere">{file?.name}</DialogDescription>
        </DialogHeader>
        {file?.format === "picture"
          ? picture && (
              <img
                src={picture}
                alt="Preview of the board"
                className="max-h-[55dvh] w-full rounded-md border object-contain"
              />
            )
          : file && (
              <pre
                tabIndex={0}
                aria-label="File contents"
                className="max-h-[55dvh] overflow-auto focus-visible:outline-2 focus-visible:outline-ring rounded-md border bg-card p-3 font-sans text-sm whitespace-pre-wrap wrap-anywhere"
              >
                {file.text}
              </pre>
            )}
        <Button
          size="lg"
          onClick={() => {
            if (file) void deliverFile(file);
          }}
        >
          Download
        </Button>
      </DialogContent>
    </Dialog>
  );
}
