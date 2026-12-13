import type { ReactNode } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { EventsPage } from './pages/EventsPage';
import { HomePage } from './pages/HomePage';
import type { AuthResponse } from './services/authService';
import { getStoredToken } from './utils/jwt';

function HomeRoute() {
  const navigate = useNavigate();

  const handleAuthenticated = (response: AuthResponse) => {
    if (response.token || response.accessToken) {
      navigate('/events');
    }
  };

  return <HomePage onAuthenticated={handleAuthenticated} />;
}

function ProtectedEventsRoute({ children }: { children: ReactNode }) {
  const token = getStoredToken();
  if (!token) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route
          path="/events"
          element={
            <ProtectedEventsRoute>
              <EventsPage />
            </ProtectedEventsRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
