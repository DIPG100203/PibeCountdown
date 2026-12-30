import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { describe, expect, it } from 'vitest'
import { CountdownStack } from '../lib/countdown-stack.ts'

/*
 * Estas pruebas no tocan AWS: generan la plantilla de CloudFormation en memoria
 * y revisan que tenga lo que esperamos. Son rápidas y gratis.
 */
function template(stage: 'dev' | 'prod' = 'dev', webDist?: string) {
  // bundling-stacks vacío: no empaqueta las Lambdas con esbuild en las pruebas (es lento y no hace falta).
  const app = new App({ context: { 'aws:cdk:bundling-stacks': [] } })
  const stack = new CountdownStack(app, `Test-${stage}`, { stage, webDist })
  return Template.fromStack(stack)
}

describe('CountdownStack', () => {
  it('el User Pool no permite registrarse solo', () => {
    template().hasResourceProperties('AWS::Cognito::UserPool', {
      AdminCreateUserConfig: Match.objectLike({ AllowAdminCreateUserOnly: true }),
    })
  })

  it('el cliente web no tiene secreto y usa SRP', () => {
    template().hasResourceProperties('AWS::Cognito::UserPoolClient', {
      GenerateSecret: false,
      ExplicitAuthFlows: Match.arrayWith(['ALLOW_USER_SRP_AUTH']),
    })
  })

  it('crea los grupos admin y viewer', () => {
    const t = template()
    t.resourceCountIs('AWS::Cognito::UserPoolGroup', 2)
    t.hasResourceProperties('AWS::Cognito::UserPoolGroup', { GroupName: 'admin' })
    t.hasResourceProperties('AWS::Cognito::UserPoolGroup', { GroupName: 'viewer' })
  })

  it('la tabla cobra por petición (sin capacidad reservada)', () => {
    template().hasResourceProperties('AWS::DynamoDB::GlobalTable', { BillingMode: 'PAY_PER_REQUEST' })
  })

  it('en prod conserva los datos aunque se borre el stack', () => {
    const t = template('prod')
    const pools = t.findResources('AWS::Cognito::UserPool')
    const tables = t.findResources('AWS::DynamoDB::GlobalTable')
    expect(Object.values(pools)[0]?.DeletionPolicy).toBe('Retain')
    expect(Object.values(tables)[0]?.DeletionPolicy).toBe('Retain')
  })

  it('en dev se borra todo al destruir el stack', () => {
    const pools = template('dev').findResources('AWS::Cognito::UserPool')
    expect(Object.values(pools)[0]?.DeletionPolicy).toBe('Delete')
  })

  it('/time es pública y /countdown exige el token de Cognito', () => {
    const t = template()
    t.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'GET /time', AuthorizationType: 'NONE' })
    t.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'GET /countdown', AuthorizationType: 'JWT' })
    t.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'PUT /countdown', AuthorizationType: 'JWT' })
  })

  it('las rutas de invitados exigen el token de Cognito', () => {
    const t = template()
    for (const route of ['GET /users', 'POST /users', 'POST /users/resend', 'PATCH /users/{username}']) {
      t.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: route, AuthorizationType: 'JWT' })
    }
  })

  it('solo la Lambda de invitar puede crear usuarios en Cognito', () => {
    const policies = template().findResources('AWS::IAM::Policy')
    const withCreate = Object.values(policies).filter((p) => JSON.stringify(p).includes('cognito-idp:AdminCreateUser'))
    expect(withCreate).toHaveLength(1)
    expect(JSON.stringify(withCreate[0])).not.toContain('AdminDisableUser')
  })

  it('las Lambdas usan Node 24 en ARM', () => {
    const t = template()
    t.resourcePropertiesCountIs('AWS::Lambda::Function', { Runtime: 'nodejs24.x', Architectures: ['arm64'] }, 6)
  })

  it('la API tiene límite de peticiones', () => {
    template().hasResourceProperties('AWS::ApiGatewayV2::Stage', {
      DefaultRouteSettings: Match.objectLike({ ThrottlingRateLimit: 10, ThrottlingBurstLimit: 20 }),
    })
  })

  it('el bucket del sitio es privado', () => {
    template().hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true },
    })
  })

  it('CloudFront manda /api/* a API Gateway sin caché y el resto a S3 con HTTPS', () => {
    template().hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: 'index.html',
        DefaultCacheBehavior: Match.objectLike({ ViewerProtocolPolicy: 'redirect-to-https' }),
        CacheBehaviors: [
          Match.objectLike({
            PathPattern: '/api/*',
            CachePolicyId: '4135ea2d-6df8-44a3-9df3-4b5a84be39ad', // Managed-CachingDisabled
            OriginRequestPolicyId: 'b689b0a8-53d0-40ab-baf2-68738e2966ac', // Managed-AllViewerExceptHostHeader
          }),
        ],
      }),
    })
  })

  it('no convierte los errores en index.html (así los 403 de la API llegan tal cual)', () => {
    template().hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({ CustomErrorResponses: Match.absent() }),
    })
  })

  it('sube el front y genera config.json solo cuando hay build', () => {
    expect(Object.keys(template().findResources('Custom::CDKBucketDeployment'))).toHaveLength(0)

    const dist = mkdtempSync(join(tmpdir(), 'dist-'))
    mkdirSync(join(dist, 'assets'))
    writeFileSync(join(dist, 'index.html'), '<!doctype html>')
    writeFileSync(join(dist, 'assets', 'index-abc.js'), '')
    const deployments = template('dev', dist).findResources('Custom::CDKBucketDeployment')
    expect(Object.keys(deployments)).toHaveLength(2)
    expect(JSON.stringify(deployments)).toContain('immutable')
    expect(JSON.stringify(deployments)).toContain('no-cache')
  })

  it('las funciones de CloudFront reescriben bien las rutas', () => {
    // Ejecutamos el código tal como queda en la plantilla: así un error de escritura se detecta aquí y no en AWS.
    const fns = template().findResources('AWS::CloudFront::Function')
    const run = (comment: string, uri: string) => {
      const fn = Object.values(fns).find((f) => f.Properties.FunctionConfig.Comment.includes(comment))
      const handler = new Function(`${fn?.Properties.FunctionCode}; return handler`)()
      return handler({ request: { uri } }).uri
    }
    expect(run('React Router', '/admin')).toBe('/index.html')
    expect(run('React Router', '/')).toBe('/index.html')
    expect(run('React Router', '/assets/index-abc.js')).toBe('/assets/index-abc.js')
    expect(run('API Gateway', '/api/countdown')).toBe('/countdown')
    expect(run('API Gateway', '/api/users/abc')).toBe('/users/abc')
  })
})
