import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib'
import * as cognito from 'aws-cdk-lib/aws-cognito'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import type { Construct } from 'constructs'

export type CountdownStackProps = StackProps & {
  /** Ambiente: "dev" para probar, "prod" para lo que ven tus amigos. */
  stage: 'dev' | 'prod'
}

/**
 * Toda la infraestructura del proyecto en un solo stack de CloudFormation.
 * Hoy (día 8): Cognito para los usuarios y DynamoDB para la configuración del reloj.
 * Día 9: API Gateway + Lambdas. Día 10: S3 + CloudFront para el front.
 */
export class CountdownStack extends Stack {
  constructor(scope: Construct, id: string, props: CountdownStackProps) {
    super(scope, id, props)

    const isProd = props.stage === 'prod'
    // En dev, al destruir el stack se borra todo. En prod se conservan los datos aunque borres el stack.
    const removalPolicy = isProd ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY

    // ---------- Cognito: quién puede entrar ----------

    const userPool = new cognito.UserPool(this, 'UserPool', {
      userPoolName: `pibe-countdown-${props.stage}`,
      featurePlan: cognito.FeaturePlan.LITE, // el plan básico; entra en la capa gratuita
      selfSignUpEnabled: false, // nadie se registra solo: solo entra quien invita el admin
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: { email: { required: true, mutable: true } },
      passwordPolicy: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
        tempPasswordValidity: Duration.days(7), // la contraseña temporal de la invitación dura 7 días
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      userInvitation: {
        emailSubject: 'Te invitaron a una cuenta regresiva',
        emailBody:
          'Hola. Te invitaron a ver una cuenta regresiva privada.<br><br>' +
          'Tu usuario: {username}<br>Tu contraseña temporal: {####}<br><br>' +
          'Al entrar por primera vez te pedirá crear tu propia contraseña.',
      },
      removalPolicy,
    })

    // El "cliente" es la app que se conecta al User Pool: tu front en React.
    const userPoolClient = userPool.addClient('WebClient', {
      userPoolClientName: 'web',
      generateSecret: false, // una app de navegador no puede guardar secretos
      authFlows: { userSrp: true }, // SRP: la contraseña nunca viaja tal cual por la red
      preventUserExistenceErrors: true, // no revela si un correo existe o no
      accessTokenValidity: Duration.hours(1),
      idTokenValidity: Duration.hours(1),
      refreshTokenValidity: Duration.days(30), // la sesión dura 30 días sin volver a escribir la contraseña
    })

    // Grupos: deciden qué puede hacer cada quien. El nombre coincide con GROUPS de @pibe/shared.
    new cognito.CfnUserPoolGroup(this, 'AdminGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'admin',
      description: 'Puede cambiar la configuración del reloj e invitar personas',
    })
    new cognito.CfnUserPoolGroup(this, 'ViewerGroup', {
      userPoolId: userPool.userPoolId,
      groupName: 'viewer',
      description: 'Solo puede ver el reloj',
    })

    // ---------- DynamoDB: la configuración del reloj ----------

    const table = new dynamodb.TableV2(this, 'CountdownTable', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(), // pagas por petición; con tu tráfico es $0
      removalPolicy,
    })

    // ---------- Salidas: los valores que necesitas copiar ----------

    new CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId, description: 'Va en VITE_USER_POOL_ID' })
    new CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId, description: 'Va en VITE_USER_POOL_CLIENT_ID' })
    new CfnOutput(this, 'TableName', { value: table.tableName })
  }
}