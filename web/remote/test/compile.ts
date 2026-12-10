import { createClient, openMux, type ApiError, type Subscription } from "../src/index.ts";
import { METHODS, type Methods, type NoteErrorCode, type Streams } from "./notes.ts";

/**
 * Typed calls through the generic client and multiplexer. A wrong param, result or name fails the type check of
 * this file; it is never run.
 */
export function typedCalls(baseUrl: string) {
  const client = createClient<Methods>(METHODS, { baseUrl });
  const mux = openMux<Streams>(`${baseUrl}/mux`);
  const text: Promise<string> = client.note.get({ id: 1 }).then((note) => note.text);
  const saved = client.call("note/save", { request_id: "r-1", id: 1, text: "" });
  const ticks: Subscription = mux.follow("clock/ticks", { every: 1 }, { onItem: (tick) => tick.at });
  const known = (error: ApiError<NoteErrorCode>) => error.is("note/not-found");
  // @ts-expect-error an unknown method
  client.note.drop({ id: 1 });
  // @ts-expect-error a wrong param
  client.note.get({ id: "1" });
  // @ts-expect-error an unknown stream
  mux.follow("clock/tocks", { every: 1 }, { onItem: () => {} });
  // @ts-expect-error a code the API does not have
  const unknown = (error: ApiError<NoteErrorCode>) => error.is("note/gone");
  return { text, saved, ticks, known, unknown };
}
