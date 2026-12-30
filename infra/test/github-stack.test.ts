import { App } from 'aws-cdk-lib'
import { Template } from 'aws-cdk-lib/assertions'
import { describe, expect, it } from 'vitest'
import { GithubStack } from '../lib/github-stack.ts'

function template() {
  const app = new App()
  const stack = new GithubStack(app, 'Test-github', {
    repo: 'DIPG100203/PibeCountdown',
    environment: 'production',
    env: { account: '111111111111', region: 'us-east-2' },
  })
  return Template.fromStack(stack)
}

describe('GithubStack', () => {
  it('confía solo en los tokens de GitHub para STS', () => {
    template().hasResourceProperties('AWS::IAM::OIDCProvider', {
      Url: 'https://token.actions.githubusercontent.com',
      ClientIdList: ['sts.amazonaws.com'],
    })
  })

  it('el rol solo lo puede usar este repo en el ambiente production', () => {
    const roles = Object.values(template().findResources('AWS::IAM::Role'))
    const condition = JSON.stringify(roles[0]?.Properties.AssumeRolePolicyDocument)
    expect(condition).toContain('repo:DIPG100203/PibeCountdown:environment:production')
    expect(condition).toContain('sts.amazonaws.com')
  })

  it('el rol no es administrador: solo puede usar los roles de cdk bootstrap', () => {
    const policies = JSON.stringify(template().findResources('AWS::IAM::Policy'))
    expect(policies).toContain('arn:aws:iam::111111111111:role/cdk-hnb659fds-*-111111111111-us-east-2')
    expect(policies).not.toContain('"Action":"*"')
    expect(policies).not.toContain('AdministratorAccess')
  })
})
