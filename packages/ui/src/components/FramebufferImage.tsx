import Box from '@mui/material/Box';
import type { ReactElement } from 'react';

export type FramebufferImageProps = {
  src?: string;
  alt: string;
};

export function FramebufferImage({ src, alt }: FramebufferImageProps): ReactElement {
  if (!src) {
    return (
      <Box
        sx={{
          width: '100%',
          aspectRatio: '16 / 9',
          bgcolor: 'action.hover',
          borderRadius: 1,
          border: 1,
          borderColor: 'divider',
        }}
      />
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt={alt}
      sx={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        display: 'block',
        borderRadius: 1,
        bgcolor: 'common.black',
      }}
    />
  );
}
