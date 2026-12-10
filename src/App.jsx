import useRoute from "./hooks/useRoute";
import AppShell from "./layouts/AppShell";
import Dashboard from "./pages/Dashboard";
import DailyPage from "./pages/DailyPage";
import ScheduledPage from "./pages/ScheduledPage";
import RemindersPage from "./pages/RemindersPage";
import HistoryPage from "./pages/HistoryPage";
import "./styles/app.css";

const PAGES = {
  dashboard: Dashboard,
  daily: DailyPage,
  scheduled: ScheduledPage,
  reminders: RemindersPage,
  history: HistoryPage,
};

function App() {
  const route = useRoute();
  const Page = PAGES[route];

  return (
    <AppShell route={route}>
      <Page />
    </AppShell>
  );
}

export default App;
