import { useRef, useState, useCallback, useId } from "react";
import { stageClient } from "@/api/stageClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Upload, Image } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { prepareImageForUpload } from "@/lib/imageUpload";

/**
 * Image field: paste a URL, click/drop on the preview zone, or use Upload.
 * Uses native <label htmlFor> (not input.click) so iOS file pickers work.
 */
const glassInputCls =
  "w-full bg-white/10 border border-white/20 text-white placeholder-white/35 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-white/55 focus:bg-white/15 transition-all h-9";

export default function ImageUploadField({
  value,
  onChange,
  label,
  preview = "landscape",
  placeholder = "https://…",
  variant = "default",
}) {
  const { t } = useTranslation();
  const isGlass = variant === "glass";
  const fileRef = useRef(null);
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const previewHeight = preview === "landscape" ? "h-36" : preview === "hero" ? "h-40" : "h-20";

  const uploadFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith("image/")) {
      setUploadError(t("commonPages.uploadInvalid"));
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const prepared = await prepareImageForUpload(file, {
        maxDimension: preview === "hero" ? 2400 : 1800,
        quality: 0.86,
        maxBytes: 6 * 1024 * 1024,
        fallbackName: "stage-image.jpg",
      });
      if (prepared.size > 10 * 1024 * 1024) {
        throw new Error(t("commonPages.uploadLarge"));
      }
      const result = await stageClient.integrations.Core.UploadFile({ file: prepared });
      if (!result?.file_url) throw new Error("Upload failed — no URL returned.");
      onChange(result.file_url);
    } catch (err) {
      const msg = t("commonPages.uploadFailed");
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  }, [onChange, preview, t]);

  function handleFileInput(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) uploadFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  return (
    <div className="space-y-1.5">
      {label && (
        <p className={cn(
          "text-[10px] uppercase tracking-widest font-semibold",
          isGlass ? "text-white/45" : "text-muted-foreground"
        )}>
          {label}
        </p>
      )}

      <input
        id={inputId}
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={uploading}
        onChange={handleFileInput}
      />

      {/* Dropzone + preview — label so iOS opens the picker */}
      <label
        htmlFor={uploading ? undefined : inputId}
        onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
        onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); }}
        onDrop={handleDrop}
        className={cn(
          "group relative w-full rounded-xl border border-dashed mb-2 overflow-hidden transition-colors text-left block cursor-pointer touch-manipulation",
          previewHeight,
          dragOver
            ? isGlass ? "border-white/60 bg-white/15" : "border-primary bg-primary/10"
            : isGlass
              ? "border-white/25 bg-white/5 hover:border-white/40 hover:bg-white/10"
              : "border-border bg-muted/30 hover:border-primary/40 hover:bg-muted/50",
          uploading && "opacity-60 cursor-wait pointer-events-none"
        )}
      >
        {value ? (
          <>
            <img src={value} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
            <div className="absolute inset-0 bg-black/40 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <p className="text-[10px] uppercase tracking-widest text-white font-semibold">
                {uploading ? t("commonPages.uploadBusy") : t("commonPages.uploadReplace")}
              </p>
            </div>
          </>
        ) : (
          <div className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4",
            isGlass ? "text-white/40" : "text-muted-foreground/50"
          )}>
            <Image className="w-7 h-7" />
            <p className="text-[10px] uppercase tracking-widest font-semibold text-center">
              {uploading ? t("commonPages.uploadBusy") : dragOver ? t("commonPages.uploadDrop") : t("commonPages.uploadBrowse")}
            </p>
          </div>
        )}
      </label>

      {/* URL + upload button */}
      <div className="flex gap-2 items-center">
        {isGlass ? (
          <input
            type="text"
            value={value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className={`${glassInputCls} flex-1 min-w-0`}
          />
        ) : (
          <Input
            value={value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="h-8 text-xs flex-1"
          />
        )}
        <label
          htmlFor={uploading ? undefined : inputId}
          className={cn(
            "inline-flex h-8 items-center justify-center gap-1.5 px-3 shrink-0 rounded-md border text-[10px] font-medium cursor-pointer touch-manipulation",
            isGlass
              ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
              : "border-input bg-background hover:bg-accent hover:text-accent-foreground",
            uploading && "pointer-events-none opacity-50"
          )}
        >
          <Upload className="w-3 h-3" />
          {uploading ? "…" : t("commonPages.uploadButton")}
        </label>
        {value && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={cn(
              "h-8 px-2 shrink-0",
              isGlass ? "text-white/50 hover:text-red-300 hover:bg-white/10" : "text-muted-foreground hover:text-destructive"
            )}
            onClick={() => { setUploadError(null); onChange(""); }}
            disabled={uploading}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {uploadError && (
        <p className={cn("text-[10px]", isGlass ? "text-red-300" : "text-destructive")}>{uploadError}</p>
      )}
    </div>
  );
}
