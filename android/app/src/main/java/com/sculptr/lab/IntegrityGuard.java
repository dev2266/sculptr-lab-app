package com.sculptr.lab;

import android.content.Context;
import android.os.Build;
import java.io.File;

public class IntegrityGuard {

    /**
     * Basic Root Detection.
     * Checks for common su binaries and test-keys.
     */
    public static boolean isDeviceRooted() {
        String[] paths = {
            "/system/app/Superuser.apk",
            "/sbin/su",
            "/system/bin/su",
            "/system/xbin/su",
            "/data/local/xbin/su",
            "/data/local/bin/su",
            "/system/sd/xbin/su",
            "/system/bin/failsafe/su",
            "/data/local/su"
        };
        for (String path : paths) {
            if (new File(path).exists()) return true;
        }
        
        String buildTags = Build.TAGS;
        return buildTags != null && buildTags.contains("test-keys");
    }

    /**
     * Tamper Detection logic.
     * In a production app, this would use the Play Integrity API to verify the APK signature.
     */
    public static boolean isApkTampered(Context context) {
        // Placeholder for Play Integrity API logic
        // If the signature doesn't match the developer key, return true
        return false; 
    }

    /**
     * Self-Termination and Data Wipe if integrity is compromised.
     */
    public static void secureSelfTerminate(Context context) {
        // Wipe local IndexedDB and SharedPreferences
        context.getSharedPreferences("elite_growth_vault", Context.MODE_PRIVATE).edit().clear().apply();
        // Terminate the process
        android.os.Process.killProcess(android.os.Process.myPid());
        System.exit(1);
    }
}
