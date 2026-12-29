package com.sculptr.lab;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetPlugin")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void updateWidgetData(PluginCall call) {
        int anabolicProgress = call.getInt("anabolicProgress", 0);
        String anabolicStatusText = call.getString("anabolicStatusText", "0%");
        String mpsWindowText = call.getString("mpsWindowText", "No data");

        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putInt("anabolicProgress", anabolicProgress);
        editor.putString("anabolicStatusText", anabolicStatusText);
        editor.putString("mpsWindowText", mpsWindowText);
        editor.apply();

        RecoveryWidget.updateAllWidgets(context);
        call.resolve();
    }
}
