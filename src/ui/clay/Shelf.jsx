import useLoader from "../../hooks/useLoader";
import { loadProfile } from "../../lib/api";
import Avatar from "../Avatar";
import Icon from "../Icon";
import Logo from "../Logo";

// Clay: the navigation, a shelf across the top of the screen. The logo,
// search, tools (children) and your profile, then a block of clay per page,
// each in that page's own colour (styles/clay.css). The open page's block is
// squashed into the shelf. The blocks stay in view while you scroll.
// Phones use the shared top bar and tab bar instead.
export default function Shelf({ pages, route, user, children }) {
  const profile = useLoader(() => loadProfile(user.id), `profile-${user.id}`);
  const name = profile.data?.display_name || user.email;
  return (
    <>
      <div className="shelf-top">
        <Logo />
        <a href="#/search" className={`shelf-search ${route === "search" ? "active" : ""}`} title="Search ( / )"
          aria-current={route === "search" ? "page" : undefined}>
          <Icon name="search" size={18} /> Search <kbd>/</kbd>
        </a>
        <div className="shelf-tools">{children}</div>
        <a href="#/profile" className={`shelf-profile ${route === "profile" ? "active" : ""}`} title="Settings"
          aria-current={route === "profile" ? "page" : undefined}>
          <Avatar profile={profile.data} email={user.email} size={36} />
          <span className="shelf-name">{name}</span>
        </a>
      </div>
      <nav className="shelf" aria-label="Pages">
        {pages.map((n) => (
          <a key={n.route} href={`#/${n.route}`} className={`block clay-${n.route} ${route === n.route ? "active" : ""}`}
            aria-current={route === n.route ? "page" : undefined}>
            <Icon name={n.icon} size={20} />
            <span>{n.short ?? n.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
