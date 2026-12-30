import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { App, Tags } from 'aws-cdk-lib'
import { CountdownStack } from '../lib/countdown-stack.ts'

const app = new App()

// El ambiente se elige al desplegar: npm run deploy -w infra -- -c stage=prod  (por defecto: dev)
const stage = app.node.tryGetContext('stage') === 'prod' ? 'prod' : 'dev'

// El build del front. Se genera con: npm run build (o de una vez: npm run deploy, desde la raíz).
const webDist = join(import.meta.dirname, '../../apps/web/dist')
if (!existsSync(join(webDist, 'index.html'))) {
  throw new Error('No encuentro apps/web/dist. Compila el front antes de desplegar: npm run build (en la raíz).')
}

new CountdownStack(app, `PibeCountdown-${stage}`, {
  stage,
  webDist,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-2',
  },
  description: `Cuenta regresiva privada (${stage})`,
})

// Etiquetas en todos los recursos: así en la factura de AWS ves cuánto cuesta este proyecto.
Tags.of(app).add('project', 'pibe-countdown')
Tags.of(app).add('stage', stage)