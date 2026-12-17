import Icon from "./Icon";
import { projectColor, projectIcon } from "../lib/projectStyle";

// A project's icon in its colour.
export default function ProjectIcon({ project, size = 18 }) {
  return (
    <span className="folder-icon" style={{ "--pc": projectColor(project) }}>
      <Icon name={projectIcon(project)} size={size} />
    </span>
  );
}
