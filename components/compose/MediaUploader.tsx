"use client";

import { useState, useCallback, useRef } from "react";
import { Upload, X, ImageIcon, Film, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface MediaUploaderProps {
  mediaUrls: string[];
  onChange: (urls: string[]) => void;
}

function isVideo(url: string) {
  return /\.(mp4|mov|webm|avi)$/i.test(url);
}

export function MediaUploader({ mediaUrls, onChange }: MediaUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      setUploading(true);
      const newUrls: string[] = [];

      for (const file of files) {
        // 50 MB limit
        if (file.size > 50 * 1024 * 1024) {
          toast.error(`${file.name} is too large (max 50 MB)`);
          continue;
        }
        const ext = file.name.split(".").pop();
        const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error } = await supabase.storage.from("media").upload(path, file);

        if (error) {
          toast.error(`Failed to upload ${file.name}`);
        } else {
          const { data: { publicUrl } } = supabase.storage.from("media").getPublicUrl(path);
          newUrls.push(publicUrl);
        }
      }

      if (newUrls.length > 0) {
        onChange([...mediaUrls, ...newUrls]);
        toast.success(`${newUrls.length} file${newUrls.length > 1 ? "s" : ""} uploaded`);
      }
      setUploading(false);
    },
    [mediaUrls, onChange, supabase.storage]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      uploadFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    uploadFiles(files);
  };

  const removeMedia = (index: number) => {
    onChange(mediaUrls.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {/* Uploaded media grid */}
      {mediaUrls.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {mediaUrls.map((url, i) => (
            <div
              key={url}
              className="relative aspect-square rounded-md overflow-hidden border border-[#E4E4E7] group bg-muted"
            >
              {isVideo(url) ? (
                <div className="w-full h-full flex items-center justify-center bg-black/80">
                  <Film className="h-6 w-6 text-white" />
                </div>
              ) : (
                <img
                  src={url}
                  alt={`Upload ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => removeMedia(i)}
                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
              >
                <X className="h-3 w-3" />
              </button>
              <div className="absolute bottom-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {isVideo(url) ? (
                  <Film className="h-3 w-3 text-white" />
                ) : (
                  <ImageIcon className="h-3 w-3 text-white" />
                )}
              </div>
            </div>
          ))}

          {/* Add more button inline */}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="aspect-square rounded-md border-2 border-dashed border-[#E4E4E7] flex items-center justify-center hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
          >
            <Plus className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
      )}

      {/* Drop zone — only show when no media or as primary upload area */}
      {mediaUrls.length === 0 && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={cn(
            "flex flex-col items-center justify-center gap-2 py-10 border-2 border-dashed rounded-md cursor-pointer transition-all",
            dragOver
              ? "border-indigo-400 bg-indigo-50"
              : "border-[#E4E4E7] hover:border-indigo-300 hover:bg-indigo-50/30"
          )}
        >
          {uploading ? (
            <>
              <div className="h-5 w-5 border-2 border-indigo-300 border-t-indigo-600 rounded-full animate-spin" />
              <span className="text-sm text-muted-foreground">Uploading...</span>
            </>
          ) : (
            <>
              <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center">
                <Upload className="h-5 w-5 text-indigo-500" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">
                  Drop files here or{" "}
                  <span className="text-indigo-600">browse</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Images & videos up to 50 MB
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Uploading indicator when media already exists */}
      {uploading && mediaUrls.length > 0 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="h-4 w-4 border-2 border-indigo-300 border-t-indigo-600 rounded-full animate-spin" />
          Uploading...
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleInputChange}
        className="hidden"
        disabled={uploading}
      />
    </div>
  );
}
