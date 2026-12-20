import { useState } from "react";

import { Button, FormHelperText, LinearProgress, Stack } from "@mui/material";
import UploadIcon from "@mui/icons-material/Upload";


// Cloudinary's free plan also stops at 10 MB per image.
const MAX_BYTES = 10 * 1024 * 1024;
const DEFAULT_TYPES = ["image/webp"];
const TYPE_NAMES: Record<string, string> = {
  "image/webp": "WebP",
  "image/png": "PNG",
  "image/jpeg": "JPG",
};


interface ImageUploadFieldProps {
  uploading: boolean;
  progress: number;
  /** Allowed file types. WebP only unless a page says otherwise. */
  allowedTypes?: string[];
  onSelectFile: (
    event: React.ChangeEvent<HTMLInputElement>
  ) => void;
}


export default function ImageUploadField({
  uploading,
  progress,
  allowedTypes = DEFAULT_TYPES,
  onSelectFile,
}: ImageUploadFieldProps) {
  const [error, setError] = useState("");


  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];


    if (file) {
      if (!allowedTypes.includes(file.type)) {
        const names = allowedTypes.map((t) => TYPE_NAMES[t] ?? t).join(" or ");
        setError(`Please choose a ${names} image. You can convert images for free at squoosh.app.`);
        event.target.value = "";
        return;
      }


      if (file.size > MAX_BYTES) {
        setError(
          `This image is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The limit is 10 MB.`,
        );
        event.target.value = "";
        return;
      }
    }


    setError("");
    onSelectFile(event);
  };


  return (
    <Stack spacing={2}>
      <Button
        component="label"
        variant="outlined"
        startIcon={<UploadIcon />}
        disabled={uploading}
      >
        {uploading
          ? "Uploading..."
          : "Choose Image"}


        <input
          hidden
          type="file"
          accept={allowedTypes.join(",")}
          onChange={handleChange}
        />
      </Button>


      {error && <FormHelperText error>{error}</FormHelperText>}


      {uploading && (
        <LinearProgress
          variant="determinate"
          value={progress}
        />
      )}
    </Stack>
  );
}