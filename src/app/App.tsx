import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ThemeProvider, ToastProvider } from './providers';
import { PwaInstallProvider } from './pwaInstall';
import { AuthPage } from '../features/auth/AuthPage';
import { LandingPage } from '../features/landing/LandingPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
import { IdeasListPage } from '../features/ideas/IdeasListPage';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { InstallPromptBanner } from '../components/ui/InstallPromptBanner';

const IdeaDetailPage = lazy(() =>
  import('../features/ideas/IdeaDetailPage').then((m) => ({ default: m.IdeaDetailPage }))
);
const CollectionsPage = lazy(() =>
  import('../features/organisation/CollectionsPage').then((m) => ({
    default: m.CollectionsPage,
  }))
);
const CollectionDetailPage = lazy(() =>
  import('../features/organisation/CollectionDetailPage').then((m) => ({
    default: m.CollectionDetailPage,
  }))
);
const CategoriesPage = lazy(() =>
  import('../features/organisation/CategoriesPage').then((m) => ({
    default: m.CategoriesPage,
  }))
);
const TagsPage = lazy(() =>
  import('../features/organisation/TagsPage').then((m) => ({ default: m.TagsPage }))
);
const RelationshipGraphPage = lazy(() =>
  import('../features/graph/RelationshipGraphPage').then((m) => ({
    default: m.RelationshipGraphPage,
  }))
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const RediscoverPage = lazy(() =>
  import('../features/ideas/RediscoverPage').then((m) => ({ default: m.RediscoverPage }))
);
const TrashPage = lazy(() =>
  import('../features/ideas/TrashPage').then((m) => ({ default: m.TrashPage }))
);

function RouteFallback() {
  return (
    <div className="py-12 text-center text-sm text-ink-muted">
      Loading...
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <PwaInstallProvider>
            <AuthProvider>
              <BrowserRouter>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<AuthPage />} />

                    <Route element={<ProtectedRoute />}>
                      <Route element={<AppLayout />}>
                        <Route
                          path="/ideas"
                          element={
                            <IdeasListPage
                              scope="all"
                              title="All Ideas"
                              description="Every gem, reflection, and technical concept in your vault"
                            />
                          }
                        />
                        <Route path="/ideas/:id" element={<IdeaDetailPage />} />
                        <Route
                          path="/recent-added"
                          element={
                            <IdeasListPage
                              scope="recent-added"
                              title="Recently Added"
                              description="Ideas you captured most recently"
                            />
                          }
                        />
                        <Route
                          path="/recent-updated"
                          element={
                            <IdeasListPage
                              scope="recent-updated"
                              title="Recently Updated"
                              description="Ideas with the latest edits or development entries"
                            />
                          }
                        />
                        <Route
                          path="/favourites"
                          element={
                            <IdeasListPage
                              scope="favourites"
                              title="Favourites"
                              description="Your most important and revisited ideas"
                            />
                          }
                        />
                        <Route path="/collections" element={<CollectionsPage />} />
                        <Route path="/collections/:id" element={<CollectionDetailPage />} />
                        <Route path="/categories" element={<CategoriesPage />} />
                        <Route path="/tags" element={<TagsPage />} />
                        <Route path="/graph" element={<RelationshipGraphPage />} />
                        <Route path="/rediscover" element={<RediscoverPage />} />
                        <Route
                          path="/archived"
                          element={
                            <IdeasListPage
                              scope="archived"
                              title="Archived"
                              description="Preserved ideas tucked away from your active view"
                            />
                          }
                        />
                        <Route path="/trash" element={<TrashPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                      </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/ideas" replace />} />
                  </Routes>
                </Suspense>
                <InstallPromptBanner />
              </BrowserRouter>
            </AuthProvider>
          </PwaInstallProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
