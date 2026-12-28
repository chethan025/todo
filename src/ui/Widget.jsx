import { useGlass } from "../lib/glassFx";
import { useGlassKit } from "../lib/look";
import { useTheme } from "../lib/theme";
import useGlassColors from "./glass/useGlassColors";

// A card of glass over the desktop picture (Today's widgets in the Glass
// look), following the "Window glass" sliders in Settings. The kit's own
// glass is made for any photo; this picture is quiet, so more shows through.
const FACE = { light: 0.5, dark: 0.4 };
const calmGlass = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;

// 50 is the designed amount, 0 is clear, 100 is solid.
const cover = (base, opacity) => (calmGlass ? 0.96
  : opacity <= 50 ? base * (opacity / 50) : base + (1 - base) * ((opacity - 50) / 50));
// Brightness nudges the tint toward white or black, by a quarter at most.
const shade = (hex, bright) => {
  const color = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const amount = Math.min(Math.abs(bright - 100) / 200, 0.25);
  return `rgb(${color.map((c) => Math.round(c + ((bright >= 100 ? 255 : 0) - c) * amount)).join(", ")})`;
};

export default function Widget({ children, className = "", ...rest }) {
  const kit = useGlassKit();
  const theme = useTheme();
  const { pane } = useGlassColors();
  const { opacity, blur, bright } = useGlass().win;
  if (!kit) return <div className={`widget ${className}`} {...rest}>{children}</div>;
  return (
    <kit.GlassCard className={`widget rounded-[24px] ${className}`} tint={cover(FACE[theme], opacity)} blur={blur / 7}
      optics={{ tintColor: shade(theme === "light" ? "#ffffff" : pane, bright), dark: { borderAlpha: 0.28 } }} {...rest}>
      {children}
    </kit.GlassCard>
  );
}
