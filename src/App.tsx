import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { useStore } from './store';
import { TabBar, Toast } from './components/ui';
import Welcome from './screens/Welcome';
import Discover from './screens/Discover';
import PartnerProfile from './screens/PartnerProfile';
import Messages, { Requests } from './screens/Messages';
import Chat from './screens/Chat';
import Call from './screens/Call';
import Forum, { Ask, QuestionView } from './screens/Forum';
import Practice, { EventView, Notebook, RoomView } from './screens/Practice';
import Review from './screens/Quiz';
import { LevelCheck, LevelHome } from './screens/Level';
import Profile, { EditProfile, Settings, Visitors } from './screens/Profile';

function TabsLayout() {
  return (
    <div className="screen">
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </div>
      <TabBar />
    </div>
  );
}

function Home() {
  const { session, loading } = useAuth();
  if (loading) return <div className="screen" />;
  return session ? <Navigate to="/discover" replace /> : <Welcome />;
}

/** Everything except the welcome screen needs a signed-in account. */
function RequireAuth() {
  const { session, loading } = useAuth();
  const { onboarded } = useStore();
  if (loading || (session && onboarded === null)) return <div className="screen" />;
  if (!session) return <Navigate to="/" replace />;
  return onboarded ? <Outlet /> : <Navigate to="/onboarding" replace />;
}

function Onboarding() {
  const { session } = useAuth();
  const { onboarded } = useStore();
  if (!session) return <Navigate to="/" replace />;
  if (onboarded === null) return <div className="screen" />;
  return onboarded ? <Navigate to="/discover" replace /> : <EditProfile onboarding />;
}

export default function App() {
  const location = useLocation();
  return (
    <div className="app">
      <Routes location={location}>
        <Route path="/" element={<Home />} />
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<RequireAuth />}>
        <Route element={<TabsLayout />}>
          <Route path="/discover" element={<Discover />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/forum" element={<Forum />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="/u/:id" element={<PartnerProfile />} />
        <Route path="/messages/requests" element={<Requests />} />
        <Route path="/chat/:id" element={<Chat />} />
        <Route path="/call/:id" element={<Call />} />
        <Route path="/forum/q/:id" element={<QuestionView />} />
        <Route path="/forum/ask" element={<Ask />} />
        <Route path="/practice/review" element={<Review />} />
        <Route path="/practice/notebook" element={<Notebook />} />
        <Route path="/practice/level" element={<LevelHome />} />
        <Route path="/practice/level/:lang" element={<LevelCheck />} />
        <Route path="/practice/room/:id" element={<RoomView />} />
        <Route path="/practice/live/:id" element={<RoomView fromEvent />} />
        <Route path="/practice/event/:id" element={<EventView />} />
        <Route path="/profile/edit" element={<EditProfile />} />
        <Route path="/profile/visitors" element={<Visitors />} />
        <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast />
    </div>
  );
}
