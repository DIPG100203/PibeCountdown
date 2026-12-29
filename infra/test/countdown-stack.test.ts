import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { describe, expect, it } from 'vitest'
import { CountdownStack } from '../lib/countdown-stack.ts'

/*
 * Estas pruebas no tocan AWS: generan la plantilla de CloudFormation en memoria
 * y revisan que tenga lo que esperamos. Son rápidas y gratis.
 */
function template(stage: 'dev' | 'prod' = 'dev') {
  // bundling-stacks vacío: no empaqueta las Lambdas con esbuild en las pruebas (es lento y no hace falta).
  const app = new App({ context: { 'aws:cdk:bundling-stacks': [] } })
  const stack = new CountdownStack(app, `Test-${stage}`, { stage })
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
    for (const route of ['GET /users', 'POST /users', 'PATCH /users/{username}']) {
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
})