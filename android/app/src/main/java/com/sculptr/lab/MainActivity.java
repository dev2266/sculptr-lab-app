package com.sculptr.lab;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;
import android.util.Log;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "EliteGrowthLogbook";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // 1. Root & Tamper Detection
        if (IntegrityGuard.isDeviceRooted() || IntegrityGuard.isApkTampered(this)) {
            Log.e(TAG, "Integrity Compromised. Self-Terminating.");
            IntegrityGuard.secureSelfTerminate(this);
            return;
        }

        // 2. Security Vault Initialization
        try {
            SecurityVault.getHardwareMasterKey(this);
            Log.i(TAG, "Hardware-Backed Keystore Initialized.");
        } catch (Exception e) {
            Log.e(TAG, "Failed to initialize Hardware-Backed Keystore", e);
        }

        // 3. Native Engine Test
        NativeEngine engine = new NativeEngine();
        String key = engine.generateSecureKey();
        Log.d(TAG, "Native Key Generation Test: " + (key != null ? "SUCCESS" : "FAILED"));

        registerPlugin(WidgetPlugin.class);
    }
}
