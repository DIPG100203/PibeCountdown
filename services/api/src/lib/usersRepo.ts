import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminDisableUserCommand,
  AdminEnableUserCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand,
  ListUsersInGroupCommand,
  type UserType,
} from '@aws-sdk/client-cognito-identity-provider'
import { GROUPS, type InviteUser, type UserSummary } from '@pibe/shared'

/*
 * Todo lo que toca Cognito vive aquí, igual que configRepo con DynamoDB.
 * El cliente se crea fuera de las funciones: Lambda lo reutiliza entre peticiones.
 */
const client = new CognitoIdentityProviderClient({})
const POOL = process.env.USER_POOL_ID

/** Recorre todas las páginas de una lista de Cognito (máximo 60 por página). */
async function all(fetchPage: (token?: string) => Promise<{ Users?: UserType[]; next?: string }>) {
  const users: UserType[] = []
  let token: string | undefined
  do {
    const page = await fetchPage(token)
    users.push(...(page.Users ?? []))
    token = page.next
  } while (token)
  return users
}

function toSummary(user: UserType, admins: Set<string>): UserSummary {
  const username = user.Username ?? ''
  return {
    username,
    email: user.Attributes?.find((a) => a.Name === 'email')?.Value ?? '',
    status: user.UserStatus ?? 'UNKNOWN',
    enabled: user.Enabled ?? false,
    isAdmin: admins.has(username),
    createdAt: user.UserCreateDate?.getTime() ?? 0,
  }
}

/** Todos los usuarios del pool, marcando quién es admin. Los más recientes primero. */
export async function listUsers(): Promise<UserSummary[]> {
  const [users, admins] = await Promise.all([
    all(async (token) => {
      const r = await client.send(new ListUsersCommand({ UserPoolId: POOL, PaginationToken: token }))
      return { Users: r.Users, next: r.PaginationToken }
    }),
    all(async (token) => {
      const r = await client.send(new ListUsersInGroupCommand({ UserPoolId: POOL, GroupName: GROUPS.admin, NextToken: token }))
      return { Users: r.Users, next: r.NextToken }
    }),
  ])
  const adminNames = new Set(admins.map((u) => u.Username ?? ''))
  return users.map((u) => toSummary(u, adminNames)).sort((a, b) => b.createdAt - a.createdAt)
}

/**
 * Crea el usuario y Cognito le manda el correo de invitación con su contraseña temporal.
 * Después lo agrega al grupo elegido.
 */
export async function inviteUser({ email, group }: InviteUser): Promise<UserSummary> {
  const { User } = await client.send(
    new AdminCreateUserCommand({
      UserPoolId: POOL,
      Username: email,
      // Marcamos el correo como verificado: lo escribió el admin y la invitación llega ahí.
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'email_verified', Value: 'true' },
      ],
      DesiredDeliveryMediums: ['EMAIL'],
    }),
  )
  if (!User?.Username) throw new Error('Cognito no devolvió el usuario creado')

  await client.send(new AdminAddUserToGroupCommand({ UserPoolId: POOL, Username: User.Username, GroupName: group }))
  return toSummary(User, new Set(group === GROUPS.admin ? [User.Username] : []))
}

/**
 * Vuelve a mandar el correo de invitación con una contraseña temporal NUEVA.
 * Sirve cuando la anterior venció (duran 7 días) o el correo se perdió.
 * Cognito solo lo permite si la persona todavía no ha entrado por primera vez.
 */
export async function resendInvite(email: string): Promise<void> {
  await client.send(
    new AdminCreateUserCommand({ UserPoolId: POOL, Username: email, MessageAction: 'RESEND', DesiredDeliveryMediums: ['EMAIL'] }),
  )
}

/** Desactivar no borra al usuario: ya no puede iniciar sesión ni renovar su sesión. Se puede reactivar. */
export async function setUserEnabled(username: string, enabled: boolean): Promise<void> {
  const input = { UserPoolId: POOL, Username: username }
  await client.send(enabled ? new AdminEnableUserCommand(input) : new AdminDisableUserCommand(input))
}
