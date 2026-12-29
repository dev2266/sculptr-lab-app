# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Prevent decompilers from seeing original variable/method names
-repackageclasses ''
-allowaccessmodification
-optimizations !code/simplification/arithmetic,!field/*,!class/merging/*

# Protect the integrity of your Encryption/Biometric libraries
-keepattributes *Annotation*,Signature,EnclosingMethod
-keep class com.google.crypto.tink.** { *; }
-keep class androidx.biometric.** { *; }

# Hide technical strings related to the Elite Growth Protocol
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
}

# Capacitor specific rules
-keep class com.getcapacitor.** { *; }
-keep class com.sculptr.lab.** { *; }
