import { createBrowserRouter, Navigate, RouterProvider } from "react-router";
import { DemoPage } from "./pages/DemoPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { DemoAdminPage } from "./pages/DemoAdminPage";

/*
 * Mapa de rutas de la app. Cada ruta dice qué página mostrar.
 * Más adelante se agregan /demo/admin (día 6), /login, / y /admin (día 7).
 */

const router = createBrowserRouter([
  // Por ahora la raíz manda al demo. En el día 7 aquí irá el reloj privado con login.
  { path: '/', element: <Navigate to="/demo" replace /> },
  { path: '/demo', element: <DemoPage /> },
  { path: '*', element: <NotFoundPage /> },
  { path: '/demo/admin', element: <DemoAdminPage />}
])

function App() {
  return <RouterProvider router={router} />
}

export default App