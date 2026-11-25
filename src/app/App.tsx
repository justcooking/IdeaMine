import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ThemeProvider, ToastProvider } from './providers';
import { AuthPage } from '../features/auth/AuthPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
import { IdeasListPage } from '../features/ideas/IdeasListPage';
import { IdeaDetailPage } from '../features/ideas/IdeaDetailPage';
import { IdeasPlaceholderPage } from '../features/ideas/IdeasPlaceholderPage';
import { SettingsPage } from '../features/settings/SettingsPage';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<AuthPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<Navigate to="/ideas" replace />} />
                  <Route
                    path="/ideas"
                    element={
                      <IdeasListPage
                        scope="all"
                        title="All Ideas"
                        description="Every gem, reflection, and technical concept in your vault."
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
                        description="Ideas you captured most recently."
                      />
                    }
                  />
                  <Route
                    path="/recent-updated"
                    element={
                      <IdeasListPage
                        scope="recent-updated"
                        title="Recently Updated"
                        description="Ideas with the latest edits or development entries."
                      />
                    }
                  />
                  <Route
                    path="/favourites"
                    element={
                      <IdeasListPage
                        scope="favourites"
                        title="Favourites"
                        description="Your most important and revisited ideas."
                      />
                    }
                  />
                  <Route
                    path="/collections"
                    element={
                      <IdeasPlaceholderPage
                        title="Collections"
                        description="Group related ideas around broader ecosystems and themes (Phase 3)."
                      />
                    }
                  />
                  <Route
                    path="/categories"
                    element={
                      <IdeasPlaceholderPage
                        title="Categories"
                        description="Organise ideas across Tech, Islamic, Research, and custom domains (Phase 3)."
                      />
                    }
                  />
                  <Route
                    path="/tags"
                    element={
                      <IdeasPlaceholderPage
                        title="Tags"
                        description="Cross-cutting labels across all your ideas (Phase 3)."
                      />
                    }
                  />
                  <Route
                    path="/archived"
                    element={
                      <IdeasListPage
                        scope="archived"
                        title="Archived"
                        description="Preserved ideas tucked away from your active view."
                      />
                    }
                  />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/ideas" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
