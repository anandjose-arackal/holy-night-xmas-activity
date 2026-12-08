// Share or download a canvas as a PNG: the verse picture, the certificate and the village snapshot all use these.

export const canvasBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The phone's share sheet when it can share files, else a download. Throws AbortError when the child closes the sheet. */
export async function shareBlob(blob: Blob, name: string, title: string) {
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title });
  else downloadBlob(blob, name); // desktop browsers without file sharing
}
