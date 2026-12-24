import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, createClient, TRANSPORT_FAILED, type Reply, type Request } from "../src/index.ts";
import { METHODS, type Methods, type Note, type NoteErrorCode } from "./notes.ts";

const notes: Note[] = [{ id: 1, text: "first" }];

/** A host that answers from `notes`: `note/get` of a missing id is a wire error. */
const noteHost: typeof fetch = async (input, init) => {
  const method = String(input).replace(/^\/api\//, "");
  const request = JSON.parse(String(init?.body)) as Request<{ id?: number; text?: string }>;
  let result: Reply<unknown>["result"];
  switch (method) {
    case "note/get": {
      const note = notes.find((candidate) => candidate.id === request.args.id);
      result = note ? { ok: note } : { error: { code: "note/not-found", message: "no such note", details: { id: request.args.id } } };
      break;
    }
    case "note/list":
      result = { ok: { items: notes, next: null } };
      break;
    case "note/save":
      result = { ok: { id: request.args.id, text: request.args.text } };
      break;
    default:
      result = { ok: { version: "1.0.0" } };
  }
  const reply: Reply<unknown> = { rpc_id: request.rpc_id, result };
  return new Response(JSON.stringify(reply), { headers: { "content-type": "application/json" } });
};

test("call posts to the method's path and returns its result", async () => {
  const client = createClient<Methods>(METHODS, { baseUrl: "/api", fetch: noteHost });
  assert.deepEqual(await client.call("note/get", { id: 1 }), notes[0]);
  assert.deepEqual(await client.call("note/list", null), { items: notes, next: null });
});

test("groups call their methods, the shared ones under harness, and a wire error is an ApiError with its code and details", async () => {
  const client = createClient<Methods>(METHODS, { baseUrl: "/api/", fetch: noteHost });
  assert.deepEqual(await client.note.save({ request_id: "r-1", id: 2, text: "second" }), { id: 2, text: "second" });
  assert.equal((await client.harness.system.hello({})).version, "1.0.0");
  await assert.rejects(client.note.get({ id: 99 }), (error: unknown) => {
    assert.ok(error instanceof ApiError);
    const typed = error as ApiError<NoteErrorCode>;
    assert.ok(typed.is("note/not-found"));
    assert.deepEqual(typed.details, { id: 99 });
    return true;
  });
});

test("a failed transport is an ApiError of its own code", async () => {
  const unreachable = createClient<Methods>(METHODS, {
    baseUrl: "/api",
    fetch: () => Promise.reject(new TypeError("offline")),
  });
  await assert.rejects(unreachable.harness.system.hello({}), (error: ApiError) => error.is(TRANSPORT_FAILED));
  const broken = createClient<Methods>(METHODS, { baseUrl: "/api", fetch: async () => new Response("", { status: 502 }) });
  await assert.rejects(broken.harness.system.hello({}), (error: ApiError) => error.code === TRANSPORT_FAILED);
  const confused = createClient<Methods>(METHODS, {
    baseUrl: "/api",
    fetch: async () => new Response(JSON.stringify({ rpc_id: "other", result: { ok: {} } })),
  });
  await assert.rejects(confused.harness.system.hello({}), (error: ApiError) => error.code === TRANSPORT_FAILED);
});
