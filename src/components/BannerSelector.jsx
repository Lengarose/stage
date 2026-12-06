import { useProfileText } from "@/hooks/useProfileText";
import { useState, useRef, useEffect, useId } from "react";
import BannerPreviewEditor from "./BannerPreviewEditor";
import { stageClient } from "@/api/stageClient";
import { prepareImageForUpload } from "@/lib/imageUpload";
import { isPersistableMediaUrl } from "@/lib/mediaUrls";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, Move } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BannerSelector({ open, onClose, currentBannerId, onSelect, previewData, currentBannerPosition, currentBannerZoom }) {
  const pt = useProfileText();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [pendingUrl, setPendingUrl] = useState(null);
  const [repositioning, setRepositioning] = useState(false);
  const fileRef = useRef();
  const fileInputId = useId();

  // Reset state every time the dialog opens so stale uploading/error state never shows
  useEffect(() => {
    if (open) {
      setUploading(false);
      setUploadError(null);
      setPendingUrl(null);
    }
  }, [open]);

  const currentIsUrl = isPersistableMediaUrl(currentBannerId);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Clear the input immediately — before any await — so we never hit
    // "can't set value on detached element" in the finally block
    e.target.value = "";

    setUploading(true);
    setUploadError(null);

    try {
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Upload timed out. Please try again.")), 20000)
      );
      const uploadFile = await prepareImageForUpload(file, { fallbackName: "banner.jpg" });
      const result = await Promise.race([
        stageClient.integrations.Core.UploadFile({ file: uploadFile }),
        timeout,
      ]);
      if (!isPersistableMediaUrl(result?.file_url)) throw new Error("Upload failed — no URL returned.");
      setPendingUrl(result.file_url);
    } catch (err) {
      setUploadError(err?.message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function handleReposition() {
    setRepositioning(true);
    onClose();
  }

  return (<>
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose?.(); }}>
      <DialogContent
        className="bg-card border-border max-w-sm"
        // Prevent the dialog from closing when the OS file-picker opens.
        // Without this, Radix fires onInteractOutside the moment the browser
        // hands focus to the OS file dialog, closing our dialog mid-upload.
        onInteractOutside={e => e.preventDefault()}
        onPointerDownOutside={e => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">{pt("Change Banner")}</DialogTitle>
        </DialogHeader>
        <input
          id={fileInputId}
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={uploading}
          onChange={handleUpload}
        />

        <div className="space-y-3 pt-1">
          <label
            htmlFor={uploading ? undefined : fileInputId}
            className={cn(
              "flex items-center gap-3 w-full border border-dashed border-border rounded-xl p-4 text-sm text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors cursor-pointer touch-manipulation",
              uploading && "opacity-60 pointer-events-none"
            )}
          >
            {uploading
              ? <><div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin shrink-0" /> {pt("Uploading…")}</>
              : <><Upload className="w-4 h-4 shrink-0" /> {pt("Upload a banner image")}</>}
          </label>
          {uploadError && (
            <p className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {uploadError}
            </p>
          )}

          {currentIsUrl && !uploading && (
            <button
              onClick={handleReposition}
              className="flex items-center gap-3 w-full border border-border rounded-xl p-4 text-sm text-muted-foreground hover:border-primary/50 hover:text-foreground transition-colors"
            >
              <Move className="w-4 h-4 shrink-0" /> {pt("Reposition current banner")} </button>
          )}
        </div>
      </DialogContent>
    </Dialog>

    {/* Editor for newly uploaded image */}
    <BannerPreviewEditor
      open={!!pendingUrl}
      onClose={() => setPendingUrl(null)}
      imageUrl={pendingUrl}
      previewData={previewData}
      onConfirm={(url, position, zoom) => {
        setPendingUrl(null);
        onSelect(url, position, zoom);
      }}
    />

    {/* Editor for repositioning existing banner */}
    <BannerPreviewEditor
      open={repositioning}
      onClose={() => setRepositioning(false)}
      imageUrl={currentIsUrl ? currentBannerId : null}
      previewData={previewData}
      initialPosition={currentBannerPosition}
      initialZoom={currentBannerZoom}
      onConfirm={(url, position, zoom) => {
        setRepositioning(false);
        onSelect(url, position, zoom);
      }}
    />
  </>);
}
