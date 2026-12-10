import type { Attachment, WorkRef } from "../../wire";

/** The largest image the composer sends, in bytes. */
export const IMAGE_LIMIT = 5 * 1024 * 1024;

/** An image picked or pasted into the composer, ready to send. */
export interface PickedImage {
  readonly name: string;
  readonly mediaType: string;
  /** The image as base64, without the data URL prefix. */
  readonly data: string;
}

/** Why an image cannot be sent. */
export type ImageProblem = "not-image" | "too-large";

/** Checks a file and reads it as base64. */
export async function readImage(file: File): Promise<PickedImage | ImageProblem> {
  if (!file.type.startsWith("image/")) {
    return "not-image";
  }
  if (file.size > IMAGE_LIMIT) {
    return "too-large";
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return { name: file.name, mediaType: file.type, data: btoa(binary) };
}

/** A mentioned unit of a workspace as a prompt attachment. */
export function unitAttachment(unit: WorkRef): Attachment {
  return { type: "unit", unit: { kind: unit.kind, workspace: unit.workspace, key: unit.key, label: unit.label } };
}
