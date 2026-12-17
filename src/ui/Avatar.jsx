// A round badge with your initials (from your name, or your email).
function initials(profile, email) {
  const name = profile?.display_name?.trim();
  if (name) return name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (email?.[0] ?? "?").toUpperCase();
}

export default function Avatar({ profile, email, size = 36 }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
      {initials(profile, email)}
    </span>
  );
}
