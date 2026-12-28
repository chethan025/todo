import Icon from "./Icon";

// A card with a heading, a count and a link to the page it's from.
export default function Panel({ title, href, count, children, className = "" }) {
  return (
    <section className={`card panel ${className}`}>
      <div className="panel-head">
        <h2>{title}{count != null && <span className="count">{count}</span>}</h2>
        {href && <a className="link" href={href}>View all <Icon name="arrow" size={14} /></a>}
      </div>
      {children}
    </section>
  );
}
