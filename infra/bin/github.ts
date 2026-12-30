import { App, Tags } from 'aws-cdk-lib'
import { GithubStack } from '../lib/github-stack.ts'

/*
 * App de CDK aparte para el acceso de GitHub Actions.
 * Va separada del stack principal porque se despliega una sola vez y no necesita el build del front.
 *   npm run deploy:github -w infra
 */
const app = new App()

new GithubStack(app, 'PibeCountdown-github', {
  repo: 'DIPG100203/PibeCountdown',
  environment: 'production',
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'us-east-2',
  },
  description: 'Acceso de GitHub Actions para desplegar PibeCountdown (OIDC, sin llaves)',
})

Tags.of(app).add('project', 'pibe-countdown')
