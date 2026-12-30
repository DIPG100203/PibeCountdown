import { Duration, Stack, type StackProps } from 'aws-cdk-lib'
import * as iam from 'aws-cdk-lib/aws-iam'
import type { Construct } from 'constructs'

export type GithubStackProps = StackProps & {
  /** Dueño y nombre del repo, por ejemplo DIPG100203/PibeCountdown. */
  repo: string
  /** Ambiente de GitHub que puede desplegar. En GitHub se limita a la rama main. */
  environment: string
}

/**
 * Deja que GitHub Actions despliegue SIN guardar llaves de AWS en GitHub (OIDC).
 *
 * En cada ejecución, GitHub firma un token que dice "soy tal repo, en tal ambiente".
 * AWS revisa la firma y, si coincide, entrega permisos temporales (1 hora máximo).
 * Este stack se despliega una sola vez, a mano: npm run deploy:github -w infra
 */
export class GithubStack extends Stack {
  constructor(scope: Construct, id: string, props: GithubStackProps) {
    super(scope, id, props)

    // 1. AWS aprende a confiar en los tokens que firma GitHub.
    const provider = new iam.OidcProviderNative(this, 'GithubOidc', {
      url: 'https://token.actions.githubusercontent.com',
      clientIds: ['sts.amazonaws.com'],
    })

    // 2. El rol que GitHub puede usar... pero SOLO desde este repo y el ambiente "production".
    //    Un fork, otra rama u otro repo reciben un token distinto y AWS lo rechaza.
    const role = new iam.Role(this, 'DeployRole', {
      roleName: 'pibe-countdown-github-deploy',
      description: `GitHub Actions de ${props.repo} (ambiente ${props.environment})`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(provider.oidcProviderArn, {
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': `repo:${props.repo}:environment:${props.environment}`,
        },
      }),
    })

    // 3. El rol no es administrador: solo puede usar los roles que creó `cdk bootstrap`,
    //    que ya están limitados a desplegar con CloudFormation y subir archivos de CDK.
    role.addToPolicy(
      new iam.PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: [`arn:aws:iam::${this.account}:role/cdk-hnb659fds-*-${this.account}-${this.region}`],
      }),
    )
  }
}
