import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sculptr.lab',
  appName: 'Sculptr Lab',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
