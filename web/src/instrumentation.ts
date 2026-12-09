export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startSim } = await import('./server/sim')
    startSim()
  }
}
