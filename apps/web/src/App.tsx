import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { AuthProvider } from "./auth/AuthProvider";
import { RequireAuth, RequireRole } from "./auth/guards";
import { authEnabled } from "./lib/amplify";
import { ApiError } from "./api/client";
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

/*
 * La caché de datos de la API (TanStack Query). Se crea una vez, fuera del componente.
 * - retry: un 401/403 no se arregla reintentando; un error de red sí puede.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, err) => !(err instanceof ApiError && [401, 403].includes(err.status)) && count < 2,
    },
  },
})

function App() {
  // QueryClientProvider va por fuera: así AuthProvider puede limpiar la caché al cerrar sesión.
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App