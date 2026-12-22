import Icon from "../Icon";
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

// Glass, on phones: the tab bar as a floating pill whose selection travels
// as a lens. The tabs stay links; the lens finds them by their tab role.
export function GlassTabBar({ kit, tabs, value, moreOpen, onMore }) {
  const { pane } = useGlassColors();
  const item = "tab relative";
  const label = (icon, text, on) => (
    <>
      {on && <span aria-hidden="true" data-glass-highlight="" className="tab-lens absolute inset-0 rounded-full [[data-glass-moving]_&]:opacity-0" />}
      <span className="relative z-20 grid justify-items-center gap-0.5">
        <Icon name={icon} size={21} />
        <span>{text}</span>
      </span>
    </>
  );
  return (
    <kit.GlassCard className="tabbar-glass rounded-full" tint={0.6} blur={4} optics={{ dark: { tint: 0.55, tintColor: pane, borderAlpha: 0.28 } }}>
      <div role="tablist" aria-label="Pages" data-glass-host="" className="tabbar-row relative isolate rounded-full">
        <kit.GlassLens value={value} />
        {tabs.map((n) => (
          <a key={n.route} href={`#/${n.route}`} role="tab" aria-selected={value === n.route} aria-label={n.label}
            className={`${item} ${value === n.route ? "active" : ""}`}>
            {label(n.icon, n.short ?? n.label, value === n.route)}
          </a>
        ))}
        <button type="button" role="tab" aria-selected={value === "more"} aria-haspopup="dialog" aria-expanded={moreOpen}
          className={`${item} ${value === "more" ? "active" : ""}`} onClick={onMore}>
          {label("more", "More", value === "more")}
        </button>
      </div>
    </kit.GlassCard>
  );
}
