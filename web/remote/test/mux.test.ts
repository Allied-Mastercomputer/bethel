import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { openMux, type Down, type MuxSocket, type Up } from "../src/index.ts";
import type { Streams } from "./notes.ts";

/** A WebSocket the test drives: it records what the client sends and delivers what the test gives it. */
class FakeSocket implements MuxSocket {
  static sockets: FakeSocket[] = [];
  readyState = 0;
  sent: Up<unknown, unknown>[] = [];
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  constructor() {
    FakeSocket.sockets.push(this);
  }

  open(): void {
    this.readyState = 1;
    this.onopen?.(new Event("open"));
  }

  deliver(frame: Down<unknown>): void {
    this.onmessage?.(new MessageEvent("message", { data: JSON.stringify(frame) }));
  }

  drop(): void {
    this.readyState = 3;
    this.onclose?.(new Event("close") as CloseEvent);
  }

  send(data: string): void {
    this.sent.push(JSON.parse(data) as Up<unknown, unknown>);
  }

  close(): void {
    this.readyState = 3;
  }
}

function connect() {
  FakeSocket.sockets = [];
  const mux = openMux<Streams>("ws://host/api/mux", { WebSocket: FakeSocket, reconnectDelay: 0 });
  const socket = FakeSocket.sockets[0];
  assert.ok(socket);
  socket.open();
  return { mux, socket };
}

test("a stream gives its snapshot, then its items in order", () => {
  const { mux, socket } = connect();
  const script = [
    { seq: 1, value: { type: "snapshot", at: 0 } },
    { seq: 2, value: { type: "tick", at: 1 } },
    { seq: 3, value: { type: "tick", at: 2 } },
  ];
  const items: unknown[] = [];
  mux.follow("clock/ticks", { every: 1 }, { onItem: (item) => items.push(item) });
  assert.deepEqual(socket.sent, [{ type: "open", stream: 1, method: "clock/ticks", params: { every: 1 } }]);
  for (const { seq, value } of script) {
    socket.deliver({ type: "item", stream: 1, seq, value });
  }
  assert.deepEqual(items, script.map((item) => item.value));
  assert.equal((items[0] as { type: string }).type, "snapshot");
});

test("a gap reopens the stream after the last item received", () => {
  const { mux, socket } = connect();
  const seqs: number[] = [];
  let resyncs = 0;
  mux.follow("clock/ticks", { every: 1 }, { onItem: (_, seq) => seqs.push(seq), onResync: () => resyncs++ });
  socket.deliver({ type: "item", stream: 1, seq: 1, value: {} });
  socket.deliver({ type: "item", stream: 1, seq: 3, value: {} });
  assert.deepEqual(socket.sent.slice(1), [
    { type: "cancel", stream: 1 },
    { type: "open", stream: 2, method: "clock/ticks", params: { every: 1 }, after: 1 },
  ]);
  assert.equal(resyncs, 1);
  socket.deliver({ type: "item", stream: 1, seq: 4, value: {} });
  socket.deliver({ type: "item", stream: 2, seq: 2, value: {} });
  assert.deepEqual(seqs, [1, 2]);
});

test("a cancelled stream hears nothing more", () => {
  const { mux, socket } = connect();
  const items: unknown[] = [];
  const subscription = mux.follow("clock/ticks", { every: 1 }, { onItem: (item) => items.push(item) });
  subscription.cancel();
  socket.deliver({ type: "item", stream: 1, seq: 1, value: {} });
  assert.deepEqual(socket.sent.at(-1), { type: "cancel", stream: 1 });
  assert.equal(items.length, 0);
});

test("a failing stream reports its wire error", () => {
  const { mux, socket } = connect();
  let code = "";
  mux.follow("clock/ticks", { every: 9 }, { onItem: () => {}, onError: (error) => (code = error.code) });
  socket.deliver({ type: "error", stream: 1, error: { code: "clock/stopped", message: "the clock stopped" } });
  assert.equal(code, "clock/stopped");
});

test("a lost connection reopens every stream where it stopped", async () => {
  const { mux, socket } = connect();
  let resyncs = 0;
  mux.follow("clock/ticks", { every: 1 }, { onItem: () => {}, onResync: () => resyncs++ });
  socket.deliver({ type: "item", stream: 1, seq: 1, value: {} });
  socket.drop();
  await sleep(1);
  const again = FakeSocket.sockets[1];
  assert.ok(again);
  again.open();
  assert.deepEqual(again.sent, [{ type: "open", stream: 1, method: "clock/ticks", params: { every: 1 }, after: 1 }]);
  assert.equal(resyncs, 1);
  mux.close();
});