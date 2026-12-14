import useRoute from "./hooks/useRoute";
import AppShell from "./layouts/AppShell";
import Dashboard from "./pages/Dashboard";
import DailyPage from "./pages/DailyPage";
import ScheduledPage from "./pages/ScheduledPage";
import RemindersPage from "./pages/RemindersPage";
import HistoryPage from "./pages/HistoryPage";
import EventsPage from "./pages/EventsPage";
import ProjectsPage from "./pages/ProjectsPage";
import SearchPage from "./pages/SearchPage";
import "./styles/app.css";

const PAGES = {
  dashboard: Dashboard,
  daily: DailyPage,
  scheduled: ScheduledPage,
  projects: ProjectsPage,
  reminders: RemindersPage,
  events: EventsPage,
  history: HistoryPage,
  search: SearchPage,
};

function App() {
  const { route, param, focus } = useRoute();
  const Page = PAGES[route];

  return (
    <AppShell route={route}>
      <Page param={param} focus={focus} />
    </AppShell>
  );
}

export default App;
