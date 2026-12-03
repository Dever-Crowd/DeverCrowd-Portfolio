"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Star,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mediaUrl } from "@/lib/mediaUrl";
import { cn } from "@/lib/utils";

export type ProjectImageItem =
  | { id: string; kind: "existing"; url: string }
  | { id: string; kind: "new"; file: File; previewUrl: string };

const DEFAULT_MAX_IMAGES = 15;

let uidCounter = 0;
function nextImageId(): string {
  uidCounter += 1;
  return `proj-img-${Date.now()}-${uidCounter}`;
}

export function buildExistingImageItems(
  pic?: string,
  images?: string[],
): ProjectImageItem[] {
  const list = Array.isArray(images) && images.length > 0 ? images : pic ? [pic] : [];
  const unique = Array.from(new Set(list.filter(Boolean)));
  return unique.map((url) => ({
    id: nextImageId(),
    kind: "existing",
    url,
  }));
}

export function appendProjectImagesToFormData(
  formData: FormData,
  items: ProjectImageItem[],
): void {
  let newFileIndex = 0;
  const manifest: Array<
    { type: "existing"; url: string } | { type: "new"; index: number }
  > = [];

  for (const item of items) {
    if (item.kind === "existing") {
      manifest.push({ type: "existing", url: item.url });
    } else {
      formData.append("images", item.file);
      manifest.push({ type: "new", index: newFileIndex });
      newFileIndex += 1;
    }
  }

  formData.append("imageManifest", JSON.stringify(manifest));
}

export function revokeProjectImagePreviews(items: ProjectImageItem[]): void {
  for (const item of items) {
    if (item.kind === "new") {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}

interface ProjectImagesManagerProps {
  items: ProjectImageItem[];
  onChange: (next: ProjectImageItem[]) => void;
  error?: string;
  maxImages?: number;
}

export function ProjectImagesManager({
  items,
  onChange,
  error,
  maxImages = DEFAULT_MAX_IMAGES,
}: ProjectImagesManagerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const remainingSlots = maxImages - items.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${maxImages} images allowed per project`);
      return;
    }

    const validFiles = Array.from(fileList).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (validFiles.length === 0) {
      toast.error("Please select valid image files");
      return;
    }

    const accepted = validFiles.slice(0, remainingSlots);
    if (validFiles.length > remainingSlots) {
      toast.warning(`Only ${remainingSlots} more image(s) could be added (max ${maxImages})`);
    }

    const newItems: ProjectImageItem[] = accepted.map((file) => ({
      id: nextImageId(),
      kind: "new",
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    onChange([...items, ...newItems]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const removeAt = (index: number) => {
    const target = items[index];
    if (target?.kind === "new") {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(items.filter((_, i) => i !== index));
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const setAsCover = (index: number) => {
    if (index <= 0 || index >= items.length) return;
    moveItem(index, 0);
  };

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          isDragging
            ? "border-primary bg-primary/10"
            : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50",
          error && "border-destructive/70",
        )}
      >
        <input
          ref={inputRef}
          id="images"
          name="images"
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Upload className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">
            Drop web &amp; mobile screenshots here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            Supports JPG, PNG, WEBP · First image is used as the project cover ({items.length}/{maxImages})
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-1 gap-1.5"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          <ImagePlus className="h-4 w-4" />
          Add images
        </Button>
      </div>

      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item, index) => {
            const src =
              item.kind === "existing" ? mediaUrl(item.url) : item.previewUrl;
            const isCover = index === 0;

            return (
              <div
                key={item.id}
                className={cn(
                  "group relative overflow-hidden rounded-xl border bg-muted/40 transition-all",
                  isCover
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-border",
                )}
              >
                <div className="relative aspect-[4/3] w-full bg-background/60">
                  <img
                    src={src}
                    alt={`Project preview ${index + 1}`}
                    className="h-full w-full object-contain p-1"
                  />
                </div>

                {/* Top badges & delete */}
                <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between gap-1">
                  {isCover ? (
                    <Badge className="h-5 bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                      Cover
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="h-5 bg-background/85 px-1.5 text-[10px] backdrop-blur-sm"
                    >
                      #{index + 1}
                    </Badge>
                  )}

                  <button
                    type="button"
                    aria-label={`Remove image ${index + 1}`}
                    onClick={() => removeAt(index)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-destructive/90 text-white shadow-sm transition hover:bg-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Bottom reorder & set cover controls */}
                <div className="flex items-center justify-between border-t border-border bg-card/90 px-1.5 py-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      aria-label="Move image left"
                      onClick={() => moveItem(index, index - 1)}
                      className="rounded p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      aria-label="Move image right"
                      onClick={() => moveItem(index, index + 1)}
                      className="rounded p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!isCover && (
                    <button
                      type="button"
                      onClick={() => setAsCover(index)}
                      title="Set as cover image"
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition hover:bg-primary/15 hover:text-primary"
                    >
                      <Star className="h-3 w-3" />
                      Cover
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
