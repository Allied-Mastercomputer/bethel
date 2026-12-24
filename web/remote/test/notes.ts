import type { Page } from "./page.ts";

/** A note of the small API the tests use. */
export type Note = { id: number; text: string };

/** The small API's unary methods, as an API's generated `Methods` lists them. */
export type Methods = {
  "note/get": { params: { id: number }; result: Note };
  "note/list": { params: null; result: Page<Note> };
  "note/save": { params: { request_id: string; id: number; text: string }; result: Note };
  "harness/system/hello": { params: Record<string, never>; result: { version: string } };
};

/** What each method does, as an API's generated `METHODS` lists it. */
export const METHODS = {
  "note/get": { kind: "query" },
  "note/list": { kind: "query" },
  "note/save": { kind: "command", risk: "plain" },
  "harness/system/hello": { kind: "query" },
} as const;

/** The small API's streams. */
export type Streams = {
  "clock/ticks": { params: { every: number }; item: { type: "snapshot" | "tick"; at: number }; uplink: never };
};

/** The small API's error codes. */
export type NoteErrorCode = "note/not-found";
