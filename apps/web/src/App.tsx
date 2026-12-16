import { Clock } from "./features/countdown/Clock";

// Fecha de ejemplo: 3 días, 5 horas y 20 minutos desde que abres la página.
// En el día 5 vendrá de los datos de ejemplo y en el día 9 de la API.

const TARGET = Date.now() + 60 * 60 * 1000 + 5000

function App() {
  return <Clock title="Dias para Doomsday" target={TARGET} />
}

export default App