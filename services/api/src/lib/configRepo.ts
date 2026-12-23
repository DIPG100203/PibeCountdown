import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import { CountdownConfigSchema, type CountdownConfig, type UpdateCountdown } from '@pibe/shared'

/*
 * Todo lo que toca DynamoDB vive aquí. Los handlers no saben cómo se guardan los datos,
 * solo llaman a getConfig() y saveConfig(). Así es fácil probarlos sin una base de datos real.
 */

// Se crea una sola vez por Lambda (fuera del handler): las siguientes invocaciones lo reutilizan.
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}))
const TABLE = process.env.TABLE_NAME ?? ''
/** Solo hay un reloj, así que su configuración vive en un único registro con esta llave. */
const KEY = { pk: 'CONFIG#main' }

/** Lo que se muestra antes de que el admin guarde la primera configuración. */
export function defaultConfig(now = Date.now()): CountdownConfig {
  return {
    title: 'Algo se acerca',
    target: now + 7 * 24 * 60 * 60 * 1000,
    phase: 'auto',
    message: '',
    updateAt: 0,
  }
}

export async function getConfig(): Promise<CountdownConfig> {
  const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: KEY }))
  if (!Item) return defaultConfig()
  // Validamos también al leer: si algún día cambia el esquema, nos enteramos aquí y no en el navegador.
  const { pk: _pk, ...data } = Item
  return CountdownConfigSchema.parse(data)
}

export async function saveConfig(input: UpdateCountdown, by: string): Promise<CountdownConfig> {
  const config: CountdownConfig = { ...input, updateAt: Date.now(), updateBy: by }
  await db.send(new PutCommand({ TableName: TABLE, Item: { ...KEY, ...config } }))
  return config
}
