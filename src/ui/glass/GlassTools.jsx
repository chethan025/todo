import Icon from "../Icon";
import StretchHighlight from "./StretchHighlight";
import useGlassColors from "./useGlassColors";

// Glass: the toolbar's actions as one body of glass, and search beside it.
// They float over the page, so what scrolls under them bends at their rims.
export function GlassTools({ kit, undo, redo, undoTitle, redoTitle, canUndo, canRedo, light, onTheme, onHelp }) {
  const { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } = kit;
  const theme = `Switch to ${light ? "dark" : "light"} theme`;
  return (
    <GlassButtonGroup aria-label="Tools" material="clear" tint={0.45}>
      <GlassButtonGroupItem aria-label={undoTitle} title={undoTitle} disabled={!canUndo} onClick={undo} className="w-9 !px-0">
        <Icon name="undo" size={16} />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem aria-label={redoTitle} title={redoTitle} disabled={!canRedo} onClick={redo} className="w-9 !px-0">
        <Icon name="redo" size={16} />
      </GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem aria-label={theme} title={theme} onClick={onTheme} className="w-9 !px-0">
        <Icon name={light ? "moon" : "sun"} size={16} />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem aria-label="Keyboard shortcuts" title="Keyboard shortcuts ( ? )" onClick={onHelp} className="w-9 !px-0 max-[760px]:hidden">
        <Icon name="keyboard" size={16} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  );
}

export function GlassSearchLink({ kit }) {
  return (
    <kit.GlassButton asChild tint={0.45} className="glass-search max-[1100px]:w-10 max-[1100px]:!px-0">
      <a href="#/search" aria-label="Search" title="Search ( / )">
        <Icon name="search" size={16} />
        <span className="max-[1100px]:hidden">Search</span>
        <kbd className="max-[1100px]:hidden">/</kbd>
      </a>
    </kit.GlassButton>
  );
}

// The bar's edge, as strong as the other panes' (bend.js): straight in from a
// rounded rim, with a light on it.
const RIM = { bendMode: "bezel", bendDepth: 0.55, refraction: 2.4, dispersion: 0.4, rimShine: 1, borderColor: "#ffffff", borderAlpha: 0.9, outlineAlpha: 0.12 };

// Glass, on phones: the tab bar as a floating pill. Folded, only the open
// tab's icon is left of it; a tap brings the rest back.
export function GlassTabBar({ kit, tabs, value, moreOpen, onMore, folded, onUnfold }) {
  const { pane } = useGlassColors();
  const open = tabs.findIndex((n) => n.route === value); // -1: More
  return (
    <kit.GlassCard className="tabbar-glass rounded-full" tint={0.5} blur={3} optics={{ ...RIM, dark: { tint: 0.55, tintColor: pane, borderAlpha: 0.28 } }}>
      <div className="tabbar-window">
        <div className="tabbar-row" inert={folded} style={{ "--open": open < 0 ? tabs.length : open }}>
          <StretchHighlight />
          {tabs.map((n) => (
            <a key={n.route} href={`#/${n.route}`} aria-label={n.label} aria-current={value === n.route ? "page" : undefined}
              className={`tab ${value === n.route ? "active" : ""}`}>
              <Icon name={n.icon} size={21} />
              <span>{n.short ?? n.label}</span>
            </a>
          ))}
          <button type="button" aria-haspopup="dialog" aria-expanded={moreOpen} className={`tab ${value === "more" ? "active" : ""}`} onClick={onMore}>
            <Icon name="more" size={21} />
            <span>More</span>
          </button>
        </div>
      </div>
      {folded && <button type="button" className="tabbar-unfold" aria-label="Show the tabs" onClick={onUnfold} />}
    </kit.GlassCard>
  );
}
