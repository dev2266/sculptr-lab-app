package com.sculptr.lab;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class RecoveryWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        int anabolicProgress = prefs.getInt("anabolicProgress", 0);
        String anabolicStatusText = prefs.getString("anabolicStatusText", "0%");
        String mpsWindowText = prefs.getString("mpsWindowText", "No data");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.recovery_widget);
        views.setProgressBar(R.id.anabolic_ring, 100, anabolicProgress, false);
        views.setTextViewText(R.id.anabolic_status_text, anabolicStatusText);
        views.setTextViewText(R.id.mps_window_progress, mpsWindowText);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        int[] ids = appWidgetManager.getAppWidgetIds(new ComponentName(context, RecoveryWidget.class));
        for (int id : ids) {
            updateAppWidget(context, appWidgetManager, id);
        }
    }
}
