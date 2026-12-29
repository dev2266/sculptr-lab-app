/**
 * Android Security Hardening Configuration
 * 
 * This file contains the configuration for R8/ProGuard obfuscation
 * and the Root Detection logic for the "Fortress APK".
 */

// 1. R8/ProGuard Configuration (android/app/proguard-rules.pro)
/*
# Sculptr Lab - ProGuard Rules
# Protect core business logic and encryption routines

-keep class com.sculptr.lab.security.** { *; }
-keep class com.sculptr.lab.crypto.** { *; }

# Obfuscate all other classes
-repackageclasses ''
-allowaccessmodification
-optimizations !code/simplification/arithmetic,!field/*,!class/merging/*

# Protect SQLCipher and Biometric libraries
-keep class net.sqlcipher.** { *; }
-keep class androidx.biometric.** { *; }
*/

// 2. Root Detection Kotlin Script (android/app/src/main/java/com/sculptr/security/RootDetection.kt)
/*
package com.sculptr.security

import java.io.File

object RootDetection {
    fun isDeviceRooted(): Boolean {
        val paths = arrayOf(
            "/system/app/Superuser.apk",
            "/sbin/su",
            "/system/bin/su",
            "/system/xbin/su",
            "/data/local/xbin/su",
            "/data/local/bin/su",
            "/system/sd/xbin/su",
            "/system/bin/failsafe/su",
            "/data/local/su"
        )
        for (path in paths) {
            if (File(path).exists()) return true
        }
        return false
    }
    
    fun blockIfRooted() {
        if (isDeviceRooted()) {
            // Immediate termination to prevent memory dumping or hooking
            android.os.Process.killProcess(android.os.Process.myPid())
            System.exit(0)
        }
    }
}
*/

import { Capacitor } from '@capacitor/core';
import { createLogger } from './logger';

const logger = createLogger('SecurityHardening');

export const securityHardening = {
  /**
   * Verify device and environment integrity.
   * In a web environment, this checks for secure context and basic web security.
   * In a native environment, this would call native root detection plugins.
   */
  async verifyDeviceIntegrity(): Promise<boolean> {
    try {
      // 1. Check for Secure Context (HTTPS)
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        // Allow localhost for development, but warn
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          logger.warn('Running in insecure context (localhost). Allowed for development.');
        } else {
          logger.error('CRITICAL: Application is running in an insecure context (HTTP). Terminating for security.');
          return false;
        }
      }

      // 2. Basic anti-debugging check (very basic, but real)
      const start = performance.now();
      debugger; // If devtools are open, this will pause execution
      const end = performance.now();
      if (end - start > 100) {
        logger.warn('Debugger detected. Proceed with caution.');
        // We won't block it completely for web, but we log it.
      }

      // 3. Check if running in an iframe (Clickjacking protection)
      if (typeof window !== 'undefined' && window.self !== window.top) {
        // AI Studio runs in an iframe, so we allow it, but log it.
        logger.info('Running inside an iframe. Clickjacking protection bypassed for AI Studio environment.');
      }

      return true;
    } catch (e) {
      logger.error('Integrity check failed', e);
      return false;
    }
  }
};

