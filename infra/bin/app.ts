import { App, Tags } from 'aws-cdk-lib'
import { CountdownStack } from '../lib/countdown-stack.ts'

const app = new App()

// El ambiente se elige al desplegar: npm run deploy -w infra -- -c stage=prod  (por defecto: dev)
const stage = app.node.tryGetContext('stage') === 'prod' ? 'prod' : 'dev'

new CountdownStack(app, `PibeCountdown-${stage}`, {
  stage,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-1',
  },
  description: `Cuenta regresiva privada (${stage})`,
})

// Etiquetas en todos los recursos: así en la factura de AWS ves cuánto cuesta este proyecto.
Tags.of(app).add('project', 'pibe-countdown')
Tags.of(app).add('stage', stage)