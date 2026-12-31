# PibeCountdown (Inspirado en Avengers Doomsday)

Cuenta regresiva privada para un grupo de amigos, inspirada en los relojes de estreno de películas.
Solo los invitados pueden verla; un administrador cambia la fecha, el título y el mensaje, e invita a más personas desde un panel.

**[Probar el demo →](https://d19ni9bta4bavu.cloudfront.net)** · no necesita cuenta, los cambios solo se ven en tu navegador.

![Reloj de cuenta regresiva](docs/reloj.png)

## Qué hace

- **Reloj animado:** dígitos con transiciones, anillos que giran cada segundo, partículas de fondo y tic-tac opcional. En la última hora cambia de fase y se vuelve más intenso.
- **Hora del servidor:** el reloj corrige la diferencia con el reloj de tu dispositivo, así todos llegan a cero al mismo tiempo.
- **Acceso solo por invitación:** login con Cognito, cambio de la contraseña temporal al entrar la primera vez y recuperación de contraseña por código.
- **Panel de administración:** editar el reloj con vista previa en vivo, invitar por correo, reenviar invitaciones y desactivar accesos.
- **Modo demo público** (`/demo` y `/demo/admin`): la misma interfaz, con los datos en el navegador. No toca la API.

![Panel de administración del demo](docs/admin.png)

## Arquitectura

Todo es serverless y vive en un solo dominio de CloudFront: el front y la API comparten origen, así que no hace falta CORS.

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| CF[CloudFront]
  CF -->|"/, /admin, /demo"| S3[(S3 privado<br/>build de React)]
  CF -->|"/api/*"| GW[API Gateway HTTP<br/>autorizador JWT]
  U -.->|login| COG[Cognito<br/>grupos admin / viewer]
  GW --> L1[Lambdas de la cuenta regresiva] --> DB[(DynamoDB)]
  GW --> L2[Lambdas de invitados] --> COG
```

| Capa | Tecnología |
|---|---|
| Front | React 19, Vite, TypeScript, Tailwind v4, Motion, React Router, TanStack Query |
| Validación | zod, con los mismos esquemas en el front y en las Lambdas (`packages/shared`) |
| Autenticación | Amazon Cognito + Amplify Auth |
| API | API Gateway HTTP + Lambda (Node 24, ARM) |
| Datos | DynamoDB (bajo demanda) |
| Hosting | S3 + CloudFront |
| Infraestructura | AWS CDK en TypeScript, con dos ambientes: `dev` y `prod` |
| Pruebas | Vitest: front, API y plantillas de infraestructura |

## Decisiones técnicas

- **Seguridad en el servidor, no en el navegador.** Las rutas protegidas del front solo mejoran la experiencia. Quien decide es la API: el autorizador JWT exige un token de Cognito, y cada Lambda revisa además el grupo `admin` antes de escribir.
- **Permisos mínimos.** Cada Lambda recibe solo lo que usa: la que lee la configuración no puede escribir, y solo una puede crear usuarios en Cognito. Hay pruebas que lo verifican.
- **Un build para todos los ambientes.** Al desplegar, CDK genera `/config.json` con los ids de Cognito de ese stack, y el front lo lee al arrancar. El mismo build sirve para `dev` y `prod`.
- **Rutas de React sin trucos de errores.** Una función de CloudFront manda las rutas sin extensión a `index.html`. No se usa la opción de "convertir los 404 en index.html", que también se tragaría los 403 de la API.
- **Caché correcta.** Los archivos con hash en `/assets` se guardan un año; `index.html` y `config.json` nunca. Cada despliegue limpia la caché de CloudFront.
- **Sondeo en vez de WebSockets.** Los invitados piden la configuración cada 30 segundos: es más simple y cuesta casi nada para un grupo pequeño.
- **Costo cercano a $0.** Todo es de pago por uso, sin servidores encendidos, con límite de peticiones en la API y retención corta de logs.

## Estructura

```
apps/web          Front (React + Vite)
packages/shared   Esquemas de zod que usan el front y la API
services/api      Lambdas (handlers) y acceso a DynamoDB y Cognito
infra             AWS CDK: Cognito, DynamoDB, API, S3 y CloudFront
```

## Correr en local

Requisitos: Node 24 y, para usar la API, una cuenta de AWS con el stack `dev` desplegado.

```bash
npm install
npm run dev     # http://localhost:5173  (sin AWS, solo funciona /demo)
npm test        # pruebas del front, la API y la infraestructura
```

Para iniciar sesión en local, copia `apps/web/.env.example` a `apps/web/.env.local` y llénalo con los outputs del stack (`UserPoolId`, `UserPoolClientId` y `ApiUrl`). Ese archivo no se sube a GitHub.

## Desplegar

```bash
npx cdk bootstrap                  # una vez por cuenta y región (desde infra/)
npm run deploy                     # compila el front y despliega el stack dev
npm run deploy -- -c stage=prod    # producción
```

Al terminar, CDK muestra `SiteUrl`, el link de la página.

## Bitácora

El proyecto se construyó por partes, con commits pequeños por día:

- **Día 1:** proyecto base con Vite, React y TypeScript; Tailwind y tema oscuro; Vitest; cálculo del tiempo restante y de las fases, con pruebas.
- **Día 2:** hook `useNow`, reloj conectado a la lógica y dígitos animados con Motion.
- **Día 3:** anillos que giran cada segundo, partículas de fondo en canvas y tic-tac con Web Audio.
- **Día 4:** store del demo, página del demo y React Router.
- **Día 5:** vista previa del reloj con container queries, componentes de formulario y panel de administración.
- **Día 6:** monorepo con npm workspaces y esquemas compartidos de zod.
- **Día 7:** login con Amplify Auth, contexto de sesión y rutas protegidas por grupo.
- **Día 8:** Cognito y DynamoDB definidos con AWS CDK, con pruebas de la plantilla.
- **Día 9:** API con API Gateway, autorizador JWT y Lambdas; panel de invitados.
- **Día 10:** publicación con S3 y CloudFront, configuración en tiempo de ejecución y recuperación de contraseña.
- **Día 11:** pulido: vista previa del link, reenviar invitaciones, banner del demo más claro y este README.
