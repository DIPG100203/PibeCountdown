function App() {
  return (
    <main className="grid min-h-svh place-items-center bg-[radial-gradient(ellipse_70%_55%_at_50%_42%,#123a22_0%,#08120c_55%,#050806_100%)] px-4 text-center">
      <div>
        <h1 className="text-[clamp(20px,4vw,40px)] font-semibold tracking-wide">Algo se acerca</h1>
        <p className="mt-2 text-[clamp(40px,10vw,104px)] leading-none font-medium tabular-nums">
          00:00:00:00:00
        </p>
        <p className="mt-4 text-mute">Aquí irá la cuenta regresiva</p>
      </div>
    </main>
  )
}

export default App