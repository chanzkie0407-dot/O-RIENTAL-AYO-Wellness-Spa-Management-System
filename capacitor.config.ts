import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = {
  appId: 'ph.orientalayo.spa',
  appName: "O'RIENTAL AYO Spa",
  webDir: 'dist',
  bundledWebRuntime: false,
  android: { allowMixedContent: false }
}
export default config
