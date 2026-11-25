import { lazy, Suspense, useState } from "react";
import { store } from "../lib/format";
import { Office, type OfficeProps } from "./Office";

// three.js is large, so the 3D office is only downloaded when it's used.
const Office3D = lazy(() => import("./Office3D"));

type Mode = "3d" | "2d";

/** Shows the 3D office by default, with a 2D pixel-art view as a switch and as the fallback when WebGL isn't available. */
export function OfficeView(props: Omit<OfficeProps, "children">) {
  const [mode, setMode] = useState<Mode>(() => (store.get("ao.officeMode") === "2d" ? "2d" : "3d"));
  const [failed, setFailed] = useState<string | null>(null);
  const effective: Mode = failed ? "2d" : mode;

  const choose = (m: Mode) => {
    setMode(m);
    store.set("ao.officeMode", m);
  };

  const toggle = (
    <div className="seg" role="group" aria-label="Office view">
      {(["3d", "2d"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={effective === m}
          className={effective === m ? "on" : ""}
          disabled={m === "3d" && failed !== null}
          title={m === "3d" && failed ? `3D unavailable: ${failed}` : undefined}
          onClick={() => choose(m)}
        >
          {m.toUpperCase()}
        </button>
      ))}
    </div>
  );

  if (effective === "2d") return <Office {...props}>{toggle}</Office>;
  return (
    <Suspense
      fallback={
        <div className="office office3d">
          <div className="office-stage office-loading">Loading the 3D office…</div>
        </div>
      }
    >
      <Office3D {...props} onFail={setFailed}>
        {toggle}
      </Office3D>
    </Suspense>
  );
}
