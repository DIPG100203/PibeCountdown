import { join } from 'node:path'
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib'
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2'
import { HttpJwtAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers'
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations'
import * as cognito from 'aws-cdk-lib/aws-cognito'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs'
import * as logs from 'aws-cdk-lib/aws-logs'
import type { Construct } from 'constructs'

/** Carpeta con el código de las Lambdas (services/api/src/handlers). */
const HANDLERS = join(import.meta.dirname, '../../services/api/src/handlers')

export type CountdownStackProps = StackProps & {
  /** Ambiente: "dev" para probar, "prod" para lo que ven tus amigos. */
  stage: 'dev' | 'prod'
}

/**
 * Toda la infraestructura del proyecto en un solo stack de CloudFormation.
 * Cognito (usuarios), DynamoDB (configuración), Lambdas + API Gateway (backend).
 * Día 10: S3 + CloudFront para el front.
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

    // ---------- Lambdas: el código del backend ----------

    // Crea una Lambda a partir de un archivo de services/api. CDK la empaqueta con esbuild
    // (TypeScript + @pibe/shared + zod en un solo archivo pequeño) al desplegar.
    // Cada Lambda recibe solo las variables que usa: la tabla o el User Pool.
    const fn = (name: string, file: string, environment: Record<string, string> = { TABLE_NAME: table.tableName }) =>
      new NodejsFunction(this, name, {
        entry: join(HANDLERS, file),
        runtime: lambda.Runtime.NODEJS_24_X,
        architecture: lambda.Architecture.ARM_64, // Graviton: más barato que x86
        memorySize: 256,
        timeout: Duration.seconds(5),
        environment,
        bundling: { minify: true, sourceMap: true }, // el SDK de AWS ya viene en Lambda: no se empaqueta
        // Los logs se borran a la semana; si no, CloudWatch los guarda para siempre y van sumando.
        logGroup: new logs.LogGroup(this, `${name}Logs`, {
          retention: logs.RetentionDays.ONE_WEEK,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      })

    const timeFn = fn('TimeFn', 'time.ts')
    const getCountdownFn = fn('GetCountdownFn', 'getCountdown.ts')
    const putCountdownFn = fn('PutCountdownFn', 'putCountdown.ts')

    // Permisos mínimos: cada Lambda solo puede hacer lo que necesita.
    table.grantReadData(getCountdownFn) // solo leer
    table.grantWriteData(putCountdownFn) // solo escribir
    // timeFn no toca la tabla: no recibe ningún permiso.

    // Invitados: hablan con Cognito, no con la tabla.
    const poolEnv = { USER_POOL_ID: userPool.userPoolId }
    const listUsersFn = fn('ListUsersFn', 'listUsers.ts', poolEnv)
    const inviteUserFn = fn('InviteUserFn', 'inviteUser.ts', poolEnv)
    const setUserEnabledFn = fn('SetUserEnabledFn', 'setUserEnabled.ts', poolEnv)

    // Igual que con la tabla: cada una recibe solo las acciones de Cognito que usa.
    userPool.grant(listUsersFn, 'cognito-idp:ListUsers', 'cognito-idp:ListUsersInGroup')
    userPool.grant(inviteUserFn, 'cognito-idp:AdminCreateUser', 'cognito-idp:AdminAddUserToGroup')
    userPool.grant(setUserEnabledFn, 'cognito-idp:AdminEnableUser', 'cognito-idp:AdminDisableUser')

    // ---------- API Gateway: la puerta de entrada ----------

    const api = new apigw.HttpApi(this, 'Api', {
      apiName: `pibe-countdown-${props.stage}`,
      description: 'API de la cuenta regresiva',
    })

    // Revisa el token de Cognito ANTES de llamar a la Lambda: firma, expiración y que venga de tu app.
    const authorizer = new HttpJwtAuthorizer('CognitoAuthorizer', userPool.userPoolProviderUrl, {
      jwtAudience: [userPoolClient.userPoolClientId],
    })

    api.addRoutes({ path: '/time', methods: [apigw.HttpMethod.GET], integration: new HttpLambdaIntegration('TimeInt', timeFn) })
    api.addRoutes({
      path: '/countdown',
      methods: [apigw.HttpMethod.GET],
      integration: new HttpLambdaIntegration('GetCountdownInt', getCountdownFn),
      authorizer,
    })
    api.addRoutes({
      path: '/countdown',
      methods: [apigw.HttpMethod.PUT],
      integration: new HttpLambdaIntegration('PutCountdownInt', putCountdownFn),
      authorizer,
    })

    api.addRoutes({
      path: '/users',
      methods: [apigw.HttpMethod.GET],
      integration: new HttpLambdaIntegration('ListUsersInt', listUsersFn),
      authorizer,
    })
    api.addRoutes({
      path: '/users',
      methods: [apigw.HttpMethod.POST],
      integration: new HttpLambdaIntegration('InviteUserInt', inviteUserFn),
      authorizer,
    })
    api.addRoutes({
      path: '/users/{username}',
      methods: [apigw.HttpMethod.PATCH],
      integration: new HttpLambdaIntegration('SetUserEnabledInt', setUserEnabledFn),
      authorizer,
    })

    // Límite de peticiones: protege tu cuenta si alguien intenta saturar la API.
    const stage = api.defaultStage?.node.defaultChild as apigw.CfnStage
    stage.defaultRouteSettings = { throttlingRateLimit: 10, throttlingBurstLimit: 20 }

    // ---------- Salidas: los valores que necesitas copiar ----------

    new CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId, description: 'Va en VITE_USER_POOL_ID' })
    new CfnOutput(this, 'UserPoolClientId', { value: userPoolClient.userPoolClientId, description: 'Va en VITE_USER_POOL_CLIENT_ID' })
    new CfnOutput(this, 'TableName', { value: table.tableName })
    new CfnOutput(this, 'ApiUrl', { value: api.apiEndpoint, description: 'Va en API_PROXY_TARGET (desarrollo local)' })
  }
}