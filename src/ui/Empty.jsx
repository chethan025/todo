import Icon from "./Icon";

export default function Empty({ icon, children }) {
  return (
    <div className="empty">
      <Icon name={icon} size={22} />
      <p>{children}</p>
    </div>
  );
}
