import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { describe, expect, it } from 'vitest'
import { CountdownStack } from '../lib/countdown-stack.ts'

/*
 * Estas pruebas no tocan AWS: generan la plantilla de CloudFormation en memoria
 * y revisan que tenga lo que esperamos. Son rápidas y gratis.
 */
function template(stage: 'dev' | 'prod' = 'dev') {
  const app = new App()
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
})