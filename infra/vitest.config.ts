import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Generar una plantilla de CDK carga aws-cdk-lib completo: la primera vez puede tardar
    // varios segundos (más en Windows, por el antivirus). 5 s, el límite por defecto, se queda corto.
    testTimeout: 30_000,
  },
})