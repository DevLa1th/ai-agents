import type { ReactNode } from "react";

// A small set of line icons, drawn on a 16px grid to match the ruled look.

export type IconName = "pause" | "play" | "stop" | "message" | "replay" | "expand" | "collapse" | "recenter" | "camera" | "send" | "download" | "folder";

const PATHS: Record<IconName, ReactNode> = {
  pause: <path d="M5.5 3.5v9M10.5 3.5v9" />,
  play: <path d="M5 3.3v9.4L12.6 8z" fill="currentColor" stroke="none" />,
  stop: <rect x="4" y="4" width="8" height="8" fill="currentColor" stroke="none" />,
  message: <path d="M2.5 3.5h11v7.2H7.6L4.6 13v-2.3H2.5z" />,
  replay: (
    <>
      <path d="M3.2 9.2A5 5 0 1 0 4.6 4.4" />
      <path d="M2.8 2.6v2.6h2.6" />
    </>
  ),
  expand: <path d="M2.5 6.2V2.5h3.7M9.8 2.5h3.7v3.7M13.5 9.8v3.7H9.8M6.2 13.5H2.5V9.8" />,
  collapse: <path d="M6.2 2.5v3.7H2.5M13.5 6.2H9.8V2.5M9.8 13.5V9.8h3.7M2.5 9.8h3.7v3.7" />,
  recenter: (
    <>
      <circle cx="8" cy="8" r="2.6" />
      <path d="M8 1.8v2.8M8 11.4v2.8M1.8 8h2.8M11.4 8h2.8" />
    </>
  ),
  camera: (
    <>
      <rect x="1.8" y="4.3" width="8.6" height="7.4" rx="1" />
      <path d="M10.4 7.1l3.8-2v5.8l-3.8-2z" />
    </>
  ),
  send: <path d="M2.5 8h9M8.5 4.5L12 8l-3.5 3.5" />,
  download: <path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M2.5 13.5h11" />,
  folder: <path d="M2.5 4h4l1.4 1.5h5.6v7h-11z" />,
};

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
