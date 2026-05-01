export type FramebufferFormat = 'png' | 'jpeg';

export interface FramebufferQuery {
  format?: FramebufferFormat;
  /** PNG only, 1–9 */
  compression?: number;
  /** JPEG only, 1–100 */
  quality?: number;
  width?: number;
  height?: number;
}
