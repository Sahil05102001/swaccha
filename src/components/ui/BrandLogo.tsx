import { Box, type SxProps, type Theme } from "@mui/material";

import logo from "@/assets/swachha-logo.webp";

interface BrandLogoProps {
  /** Height in CSS pixels, or a responsive object such as { xs: 38, lg: 58 }. */
  height: number | Record<string, number>;
  /** Footer logo: load lazily. The navbar logo loads straight away. */
  lazy?: boolean;
  sx?: SxProps<Theme>;
}

// The file is 429 x 160. Width and height attributes let the browser reserve
// the space before the image arrives, so the page does not jump.
export default function BrandLogo({ height, lazy = false, sx }: BrandLogoProps) {
  return (
    <Box
      component="img"
      src={logo}
      alt="Swachha"
      width={429}
      height={160}
      decoding="async"
      loading={lazy ? "lazy" : "eager"}
      fetchPriority={lazy ? "auto" : "high"}
      draggable={false}
      sx={[
        { display: "block", height, width: "auto", maxWidth: "100%" },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
