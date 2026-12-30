/** Traduce los errores de Cognito a mensajes entendibles. Lo usan el login y la recuperación de contraseña. */
export function friendlyError(err: unknown): string {
  const name = err instanceof Error ? err.name : ''
  switch (name) {
    case 'NotAuthorizedException':
    case 'UserNotFoundException':
      // El mismo mensaje para los dos: así nadie puede averiguar qué correos están registrados.
      return 'Correo o contraseña incorrectos.'
    case 'InvalidPasswordException':
      return 'La contraseña no cumple los requisitos: mínimo 8 caracteres, con mayúscula, minúscula y número.'
    case 'CodeMismatchException':
      return 'El código no es correcto. Revisa el correo e intenta de nuevo.'
    case 'ExpiredCodeException':
      return 'El código ya expiró. Pide uno nuevo.'
    case 'NetworkError':
      return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.'
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return 'Demasiados intentos. Espera un momento.'
    default:
      return err instanceof Error ? err.message : 'Algo salió mal. Intenta de nuevo.'
  }
}

/** Un error con el nombre que usa Cognito (útil en pruebas). */
export function cognitoError(name: string, message = name): Error {
  return Object.assign(new Error(message), { name })
}
