export function matchesVideoContainer(bytes: Uint8Array, extension: "mp4" | "webm" | "mov") {
  if (bytes.length < 12) return false;
  const header = new TextDecoder().decode(bytes);
  if (extension === "webm") {
    return bytes[0] === 0x1a && bytes[1] === 0x45 &&
      bytes[2] === 0xdf && bytes[3] === 0xa3 && header.includes("webm");
  }
  const box = header.slice(4, 8);
  return box === "ftyp" || (extension === "mov" && ["wide", "moov", "mdat"].includes(box));
}
