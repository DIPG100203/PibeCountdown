# PibeConuntdow

Cuenta regresiva privada para un grupo de amigos, inspirada en los relojes de estreno de películas.
Incluye un panel de administración y un modo demo público.

## Stack

- **Front:** React + Vite + TypeScript + Tailwind
- **Back (próximamente):** AWS serverless: Cognito, API Gateway, Lambda, DynamoDB, S3 + CloudFront

## Correr en local

```bash
cd apps/web
npm install
npm run dev
```

## Bitácora

- **Día 1:** proyecto base, Tailwind y tema oscuro y tambien la configuracion de tiempo.
- **Día 2:** reloj conectado a la lógica, hook useNow y dígitos animados con motion.
- **Día 3:** incorporacion de reac-router.
- **Día 4:** monorepo con npm workspaces, esquemas compartidos con zod, login con Amplify Auth y rutas protegidas por grupo.
