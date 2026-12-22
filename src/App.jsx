import useRoute from "./hooks/useRoute";
import useSession from "./hooks/useSession";
import { SignIn, SetPassword } from "./ui/AuthScreens";
import Toaster from "./ui/Toaster";
import AppShell from "./layouts/AppShell";
import Dashboard from "./pages/Dashboard";
import DailyPage from "./pages/DailyPage";
import ScheduledPage from "./pages/ScheduledPage";
import RemindersPage from "./pages/RemindersPage";
import HistoryPage from "./pages/HistoryPage";
import EventsPage from "./pages/EventsPage";
import ProjectsPage from "./pages/ProjectsPage";
import SearchPage from "./pages/SearchPage";
import ProfilePage from "./pages/ProfilePage";
import LandingPage from "./pages/LandingPage";
import NotesPage from "./pages/NotesPage";
import { authLink } from "./lib/supabase";
import useLook from "./lib/look";

const PAGES = {
  dashboard: Dashboard,
  daily: DailyPage,
  scheduled: ScheduledPage,
  projects: ProjectsPage,
  reminders: RemindersPage,
  events: EventsPage,
  notes: NotesPage,
  history: HistoryPage,
  search: SearchPage,
  profile: ProfilePage,
};

// Signed out: the landing page (with a form to request an invitation), or
// the sign-in screen at #/signin. From an invite or reset email: set a
// password first. Otherwise the app, for the signed-in user's data only
// (row-level security in the database does the filtering).
function Screen() {
  const { route, param, focus } = useRoute();
  const { session, needsPassword, passwordSet } = useSession();
  // #/signin once signed in shows the dashboard.
  const Page = PAGES[route] ?? Dashboard;

  if (session === undefined) return <div className="splash" aria-busy="true" />;
  if (!session || needsPassword) {
    return (
      <>
        {session ? <SetPassword session={session} onDone={passwordSet} />
          : route === "signin" || authLink.error ? <SignIn /> : <LandingPage />}
        <Toaster />
      </>
    );
  }
  return (
    <AppShell route={route} param={param} user={session.user}>
      {/* key: a different account starts from fresh state */}
      <Page key={session.user.id} param={param} focus={focus} user={session.user} />
    </AppShell>
  );
}

// Glass: the desktop picture behind every screen. A real element, because
// the glass can only bend what is in the page (not a ::before).
export default function App() {
  const glass = useLook() === "glass";
  return (
    <>
      {glass && <div className="glass-wall" aria-hidden="true"><span /><span /><span /></div>}
      <Screen />
    </>
  );
}
