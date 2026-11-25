import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ThemeProvider, ToastProvider } from './providers';
import { AuthPage } from '../features/auth/AuthPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { AppLayout } from '../components/layout/AppLayout';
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
                      <IdeasPlaceholderPage
                        title="All Ideas"
                        description="Every gem, reflection, and technical concept in your vault."
                      />
                    }
                  />
                  <Route
                    path="/recent-added"
                    element={
                      <IdeasPlaceholderPage
                        title="Recently Added"
                        description="Ideas you captured most recently."
                      />
                    }
                  />
                  <Route
                    path="/recent-updated"
                    element={
                      <IdeasPlaceholderPage
                        title="Recently Updated"
                        description="Ideas with the latest edits or development entries."
                      />
                    }
                  />
                  <Route
                    path="/favourites"
                    element={
                      <IdeasPlaceholderPage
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
                        description="Group related ideas around broader ecosystems and themes."
                      />
                    }
                  />
                  <Route
                    path="/categories"
                    element={
                      <IdeasPlaceholderPage
                        title="Categories"
                        description="Organise ideas across Tech, Islamic, Research, and custom domains."
                      />
                    }
                  />
                  <Route
                    path="/tags"
                    element={
                      <IdeasPlaceholderPage
                        title="Tags"
                        description="Cross-cutting labels across all your ideas."
                      />
                    }
                  />
                  <Route
                    path="/archived"
                    element={
                      <IdeasPlaceholderPage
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
