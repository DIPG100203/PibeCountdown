import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { AuthProvider } from "./auth/AuthProvider";
import { RequireAuth, RequireRole } from "./auth/guards";
import { authEnabled } from "./lib/amplify";
import { CountdownPage } from "./pages/CountdownPage";
import { AdminPage } from "./pages/AdminPage";
import { LoginPage } from "./pages/LoginPage";
import { DemoPage } from "./pages/DemoPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { DemoAdminPage } from "./pages/DemoAdminPage";

/*
 * Mapa de rutas de la app. Cada ruta dice qué página mostrar.
 * Más adelante se agregan /demo/admin (día 6), /login, / y /admin (día 7).
 */

const router = createBrowserRouter([
  {
    path: '/',
    // Sin Cognito configurado (hasta el día 8), la raíz sigue mandando al demo.
    element: authEnabled ? (
      <RequireAuth>
        <CountdownPage />
      </RequireAuth>
    ) : (
      <Navigate to="/demo" replace />
    ),
  },
  {
    path: '/admin',
    element: (
      <RequireAuth>
        <RequireRole role="admin">
          <AdminPage />
        </RequireRole>
      </RequireAuth>
    ),
  },
   { path: '/login', element: <LoginPage /> },
  { path: '/demo', element: <DemoPage /> },
  { path: '/demo/admin', element: <DemoAdminPage /> },
  { path: '*', element: <NotFoundPage /> },
])

function App() {
  return(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}

export default App