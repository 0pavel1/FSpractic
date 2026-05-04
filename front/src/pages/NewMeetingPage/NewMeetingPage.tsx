import { useCreateMeetingMutation } from "@/entities/Meeting";
import { cn } from "@/shared/lib/utils";
import { UploadCloud, LoaderCircle, AlertTriangle } from "lucide-react";
import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

export const NewMeetingPage = () => {
  const { mutate, isPending, isError, error } = useCreateMeetingMutation();

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        // Передаем сам файл, а не имя
        mutate(acceptedFiles[0]);
      }
    },
    [mutate],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "audio/*": [],
      "video/*": [], // Бекенд поддерживает и видео
    },
    multiple: false,
  });

  if (isPending) {
    return (
      <div className="flex-1 flex flex-col gap-4 items-center justify-center h-full text-center p-8">
        <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
        <h2 className="text-2xl font-bold">Uploading & Analyzing...</h2>
        <p className="text-foreground/60">
          This may take a few moments. Please don't close this page.
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex-1 flex flex-col gap-4 items-center justify-center p-8 text-destructive">
        <AlertTriangle className="h-12 w-12" />
        <h1 className="text-2xl font-bold">Upload Failed</h1>
        <p>{error?.message || "An unknown error occurred."}</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm underline hover:text-destructive/80"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 p-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">Create New Analysis</h1>
        <p className="text-foreground/60 mt-2">
          Upload an audio or video file to get started.
        </p>
      </div>
      <div
        {...getRootProps()}
        className={cn(
          "flex flex-col items-center justify-center h-64 rounded-lg border-2 border-dashed border-foreground/30 text-center cursor-pointer transition-colors",
          {
            "border-primary bg-primary/10": isDragActive,
          },
        )}
      >
        <input {...getInputProps()} />
        <UploadCloud className="h-12 w-12 text-foreground/50 mb-4" />
        <p className="font-semibold">
          {isDragActive
            ? "Drop the file here..."
            : "Drag 'n' drop a file, or click to select"}
        </p>
        <p className="text-xs text-foreground/50 mt-1">
          Supported formats: MP3, WAV, MP4, MKV (Max 200MB)
        </p>
      </div>
    </div>
  );
};
