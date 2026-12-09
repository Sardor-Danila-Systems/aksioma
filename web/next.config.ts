import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import type { NextConfig } from 'next'

/** Phones on the same Wi-Fi open the dev server by the laptop's address (the app talks to the API the same way). */
const lanHosts = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal)
  .map((n) => n!.address)

const nextConfig: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: lanHosts,
  // ../core is shared with the Expo app
  turbopack: {
    root: join(__dirname, '..'),
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
}

export default nextConfig
