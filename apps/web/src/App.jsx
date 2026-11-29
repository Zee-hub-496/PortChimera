import { lazy, Suspense, useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import RequireAuth from './auth/RequireAuth.jsx';
import { CommandPaletteProvider } from './components/CommandPalette.jsx';
import AppLayout from './layouts/AppLayout.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import ShipmentLayout from './layouts/ShipmentLayout.jsx';
import AlertsHub from './pages/AlertsHub.jsx';
import CrossCheck from './pages/CrossCheck.jsx';
import Crisis from './pages/Crisis.jsx';
import Dashboard from './pages/Dashboard.jsx';
import DocumentsHub from './pages/DocumentsHub.jsx';
import GlobalMap from './pages/GlobalMap.jsx';
import Landing from './pages/Landing.tsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Register from './pages/Register.jsx';
import Settings from './pages/Settings.jsx';
import ShipmentOverview from './pages/ShipmentOverview.jsx';
import ShipmentDocuments from './pages/ShipmentDocuments.jsx';
import ShipmentRoute from './pages/ShipmentRoute.jsx';
import Shipments from './pages/Shipments.jsx';
import { Skeleton } from './components/ui.jsx';

// Maritime Intelligence pages are TypeScript and load only when opened.
const WorldMonitor = lazy(() => import('./pages/WorldMonitor.tsx'));
const EnergyWatch = lazy(() => import('./pages/EnergyWatch.tsx'));
const ShipmentExposure = lazy(() => import('./pages/ShipmentExposure.tsx'));
const ShipmentIntelligence = lazy(() => import('./pages/ShipmentIntelligence.tsx'));
const DemoPage = lazy(() => import('./features/demo/DemoPage.tsx'));

function PageFallback() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28" />
      <Skeleton className="h-28" />
    </div>
  );
}

const TITLES = [
  ['/demo', 'Interactive demo'],
  ['/login', 'Log in'],
  ['/register', 'Create account'],
  ['/dashboard', 'Dashboard'],
  ['/shipments', 'Shipments'],
  ['/map', 'Global Map'],
  ['/documents', 'Documents'],
  ['/alerts', 'Alerts'],
  ['/crisis', 'Crisis monitor'],
  ['/intelligence/world-monitor', 'World Monitor'],
  ['/intelligence/energy', 'Energy Watch'],
  ['/intelligence/exposure', 'Shipment Exposure'],
  ['/settings', 'Settings'],
];

// Scrolls to #anchors after navigation and to the top on a new page. Sets the tab title.
function RouteEffects() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const hit = TITLES.find(([prefix]) => pathname.startsWith(prefix));
    document.title = hit ? `${hit[1]} | PortChimera` : 'PortChimera';
  }, [pathname]);

  useEffect(() => {
    if (hash) {
      // Wait a frame so lazy sections exist before scrolling.
      const id = decodeURIComponent(hash.slice(1));
      const frame = requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      );
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);

  return null;
}

function Protected() {
  return (
    <RequireAuth>
      <Outlet />
    </RequireAuth>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CommandPaletteProvider>
        <RouteEffects />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />
            <Route
              path="/demo"
              element={
                <Suspense fallback={<PageFallback />}>
                  <DemoPage />
                </Suspense>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
          <Route element={<Protected />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/shipments" element={<Shipments />} />
              <Route path="/shipments/:id" element={<ShipmentLayout />}>
                <Route index element={<ShipmentOverview />} />
                <Route path="documents" element={<ShipmentDocuments />} />
                <Route path="cross-check" element={<CrossCheck />} />
                <Route path="route" element={<ShipmentRoute />} />
                <Route
                  path="intelligence"
                  element={
                    <Suspense fallback={<PageFallback />}>
                      <ShipmentIntelligence />
                    </Suspense>
                  }
                />
              </Route>
              <Route path="/map" element={<GlobalMap />} />
              <Route path="/documents" element={<DocumentsHub />} />
              <Route path="/alerts" element={<AlertsHub />} />
              <Route path="/crisis" element={<Crisis />} />
              <Route
                path="/intelligence/world-monitor"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <WorldMonitor />
                  </Suspense>
                }
              />
              <Route
                path="/intelligence/energy"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <EnergyWatch />
                  </Suspense>
                }
              />
              <Route
                path="/intelligence/exposure"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <ShipmentExposure />
                  </Suspense>
                }
              />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
          <Route element={<PublicLayout />}>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </CommandPaletteProvider>
    </AuthProvider>
  );
}
