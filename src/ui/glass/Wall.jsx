import { useEffect, useSyncExternalStore } from "react";
import { useGlass } from "../../lib/glassFx";
import { repaintKit, useGlassKit } from "../../lib/look";
import useGlassColors from "./useGlassColors";
import { pictureUrl } from "./wall";

const tall = window.matchMedia("(orientation: portrait)");
const watch = (fn) => { tall.addEventListener("change", fn); return () => tall.removeEventListener("change", fn); };

// The Glass look's background picture (Settings → Glass → Edit), behind
// every screen. A real image, because the glass can only bend what is in the
// page (not a ::before). It has a tall and a wide drawing, so circles stay
// round on any screen.
export default function Wall() {
  const { wall, soft } = useGlass();
  const colors = useGlassColors().wall;
  const portrait = useSyncExternalStore(watch, () => tall.matches);
  const kit = useGlassKit();
  useEffect(() => kit?.bendEdges(), [kit]); // the edges of the panes in front of it
  const size = portrait ? { width: 500, height: 1000 } : { width: 1600, height: 1000 };
  return (
    <div className="glass-wall" aria-hidden="true">
      <img src={pictureUrl(wall, colors, { ...size, blur: soft })} alt="" decoding="sync" onLoad={repaintKit} />
    </div>
  );
}
