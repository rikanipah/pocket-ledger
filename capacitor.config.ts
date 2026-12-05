import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.pocketledger.app',
  appName: '随身记账',
  webDir: 'dist',
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      style: 'LIGHT',
    },
  },
}

export default config
