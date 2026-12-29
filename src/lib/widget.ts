import { registerPlugin, Capacitor } from '@capacitor/core';

export interface WidgetPlugin {
  updateWidgetData(options: {
    anabolicProgress: number;
    anabolicStatusText: string;
    mpsWindowText: string;
  }): Promise<void>;
}

const WidgetPlugin = registerPlugin<WidgetPlugin>('WidgetPlugin', {
  web: {
    updateWidgetData: async (options) => {
      console.log('Widget update requested (web fallback):', options);
    }
  }
});

export const widgetService = {
  async update(anabolicProgress: number, anabolicStatusText: string, mpsWindowText: string) {
    // Widgets are only supported on native platforms (iOS/Android)
    if (Capacitor.getPlatform() === 'web') {
      return;
    }

    try {
      await WidgetPlugin.updateWidgetData({
        anabolicProgress,
        anabolicStatusText,
        mpsWindowText
      });
    } catch (e) {
      console.error('[WidgetService] Failed to update native widget:', e);
    }
  }
};
