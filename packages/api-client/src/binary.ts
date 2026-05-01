/** Normalize Axios `responseType: 'arraybuffer'` payloads (Node may use `Buffer`). */
export function responseBodyToUint8Array(data: unknown): Uint8Array | null {
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    const v = data as ArrayBufferView;
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  }
  return null;
}

export function responseBodyToArrayBuffer(data: unknown): ArrayBuffer {
  const u8 = responseBodyToUint8Array(data);
  if (!u8) {
    throw new TypeError('Expected binary framebuffer response');
  }
  const copy = new Uint8Array(u8.byteLength);
  copy.set(u8);
  return copy.buffer;
}
