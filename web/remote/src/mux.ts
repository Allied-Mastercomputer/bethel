import { ApiError } from "./errors.ts";
import type { Down } from "./gen/Down.ts";
import type { Seq } from "./gen/Seq.ts";
import type { StreamId } from "./gen/StreamId.ts";
import type { Up } from "./gen/Up.ts";

/**
 * An API's streams by name, each with its params, its items and what the client may send (an API's generated
 * `Streams`).
 */
export type StreamTable = { readonly [name: string]: { params: unknown; item: unknown; uplink: unknown } };

/** A stream method's name. */
export type StreamName<T extends StreamTable> = keyof T & string;

/** What a follower hears of its stream. */
export interface FollowHandlers<T> {
  /** The stream's next item; the first after opening (or reopening without a resume point) is its snapshot. */
  onItem(item: T, seq: Seq): void;
  /** The stream was reopened after a gap or a lost connection; items continue after the last one received. */
  onResync?(): void;
  /** The host ended the stream. */
  onEnd?(): void;
  /** The stream failed and is over. */
  onError?(error: ApiError): void;
}

/** A stream being followed. */
export interface Subscription {
  /** Stops the stream; its handlers hear nothing more. */
  cancel(): void;
}

/** The state of the connection. */
export type MuxStatus = "connecting" | "open" | "reconnecting" | "closed";

/** The part of a WebSocket the multiplexer uses. */
export interface MuxSocket {
  readonly readyState: number;
  onopen: ((event: Event) => void) | null;
  onmessage: ((event: MessageEvent) => void) | null;
  onclose: ((event: CloseEvent) => void) | null;
  send(data: string): void;
  close(): void;
}

/** How a multiplexer connects. */
export interface MuxOptions {
  /** The WebSocket constructor; the global one when absent. */
  WebSocket?: new (url: string) => MuxSocket;
  /** How long to wait before reconnecting after a lost connection, in milliseconds. */
  reconnectDelay?: number;
  /** Hears every change of the connection's state. */
  onStatus?(status: MuxStatus): void;
}

/** One connection carrying many streams. */
export interface Mux<T extends StreamTable> {
  /** Opens `stream` with `params` and passes its items to `handlers` in order. */
  follow<S extends StreamName<T>>(
    stream: S,
    params: T[S]["params"],
    handlers: FollowHandlers<T[S]["item"]>,
  ): Subscription;
  /** Closes the connection and every stream on it. */
  close(): void;
}

const OPEN = 1;

interface Followed {
  readonly method: string;
  readonly params: unknown;
  readonly handlers: FollowHandlers<never>;
  /** The last item received; 0 before the first. */
  last: number;
}

/**
 * Connects to the multiplexer at `url`. Items arrive numbered without gaps; on a gap, or when the connection comes
 * back, each stream is reopened with `after` set to the last item it received, so it resumes where it stopped.
 */
export function openMux<T extends StreamTable>(url: string, options: MuxOptions = {}): Mux<T> {
  const Socket = options.WebSocket ?? (globalThis.WebSocket as new (url: string) => MuxSocket);
  const reconnectDelay = options.reconnectDelay ?? 1000;
  const streams = new Map<StreamId, Followed>();
  let nextId = 1;
  let closed = false;
  let socket = connect("connecting");

  function status(next: MuxStatus): void {
    options.onStatus?.(next);
  }

  function send(frame: Up<unknown, unknown>): void {
    if (socket.readyState === OPEN) {
      socket.send(JSON.stringify(frame));
    }
  }

  function open(id: StreamId, followed: Followed): void {
    const after = followed.last > 0 ? { after: followed.last } : {};
    send({ type: "open", stream: id, method: followed.method, params: followed.params, ...after });
  }

  function reopen(id: StreamId, followed: Followed): void {
    send({ type: "cancel", stream: id });
    streams.delete(id);
    const fresh = nextId++;
    streams.set(fresh, followed);
    open(fresh, followed);
    followed.handlers.onResync?.();
  }

  function receive(frame: Down<unknown>): void {
    const followed = streams.get(frame.stream);
    if (followed === undefined) {
      return;
    }
    switch (frame.type) {
      case "item":
        if (frame.seq === followed.last + 1) {
          followed.last = frame.seq;
          followed.handlers.onItem(frame.value as never, frame.seq);
        } else if (frame.seq > followed.last + 1) {
          reopen(frame.stream, followed);
        }
        break;
      case "end":
        streams.delete(frame.stream);
        followed.handlers.onEnd?.();
        break;
      case "error":
        streams.delete(frame.stream);
        followed.handlers.onError?.(new ApiError(frame.error));
        break;
    }
  }

  function connect(state: "connecting" | "reconnecting"): MuxSocket {
    status(state);
    const next = new Socket(url);
    const resuming = state === "reconnecting";
    next.onopen = () => {
      status("open");
      for (const [id, followed] of streams) {
        open(id, followed);
        if (resuming) {
          followed.handlers.onResync?.();
        }
      }
    };
    next.onmessage = (event) => receive(JSON.parse(String(event.data)) as Down<unknown>);
    next.onclose = () => {
      if (closed) {
        return;
      }
      status("reconnecting");
      setTimeout(() => {
        if (!closed) {
          socket = connect("reconnecting");
        }
      }, reconnectDelay);
    };
    return next;
  }

  return {
    follow(stream, params, handlers) {
      const id = nextId++;
      const followed: Followed = { method: stream, params, handlers: handlers as FollowHandlers<never>, last: 0 };
      streams.set(id, followed);
      open(id, followed);
      return {
        cancel() {
          for (const [current, entry] of streams) {
            if (entry === followed) {
              streams.delete(current);
              send({ type: "cancel", stream: current });
            }
          }
        },
      };
    },
    close() {
      closed = true;
      streams.clear();
      socket.close();
      status("closed");
    },
  };
}
