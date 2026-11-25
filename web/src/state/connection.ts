import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientCommand, ServerMessage } from "@shared/types";
import { ONLINE } from "../lib/online";
import type { OnlineHub } from "../online/runtime";

export type ConnStatus = "connecting" | "open" | "reconnecting";

/** The app's connection: the server over a WebSocket, or the team in this page online. */
export const useServer = ONLINE ? useInPage : useSocket;

/** Online: the hub runs in this page (loaded on demand, so the normal build doesn't carry it). */
function useInPage(onMessage: (msg: ServerMessage) => void) {
  const [status, setStatus] = useState<ConnStatus>("connecting");
  const hubRef = useRef<OnlineHub | null>(null);
  const handler = useRef(onMessage);
  handler.current = onMessage;

  useEffect(() => {
    let gone = false;
    let off = () => {};
    void import("../online/runtime")
      .then((m) => m.onlineHub())
      .then((hub) => {
        if (gone) return;
        hubRef.current = hub;
        off = hub.subscribe((msg) => handler.current(msg));
        handler.current(hub.hello());
        setStatus("open");
      });
    return () => {
      gone = true;
      off();
    };
  }, []);

  const send = useCallback((cmd: ClientCommand): boolean => {
    if (!hubRef.current) return false;
    hubRef.current.send(cmd);
    return true;
  }, []);

  return { status, send };
}

/** WebSocket to the server with automatic reconnect (backoff up to 5s). */
function useSocket(onMessage: (msg: ServerMessage) => void) {
  const [status, setStatus] = useState<ConnStatus>("connecting");
  const wsRef = useRef<WebSocket | null>(null);
  const handler = useRef(onMessage);
  handler.current = onMessage;

  useEffect(() => {
    let closed = false;
    let retry = 0;
    let timer: number | undefined;

    const connect = () => {
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const ws = new WebSocket(`${proto}://${location.host}/ws`);
      wsRef.current = ws;
      ws.onopen = () => {
        retry = 0;
        setStatus("open");
      };
      ws.onmessage = (ev) => {
        try {
          handler.current(JSON.parse(ev.data));
        } catch (err) {
          console.error("Bad server message", err);
        }
      };
      ws.onclose = () => {
        if (closed) return;
        setStatus("reconnecting");
        timer = window.setTimeout(connect, Math.min(5000, 500 * 2 ** retry++));
      };
    };
    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      wsRef.current?.close();
    };
  }, []);

  const send = useCallback((cmd: ClientCommand): boolean => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(cmd));
    return true;
  }, []);

  return { status, send };
}
