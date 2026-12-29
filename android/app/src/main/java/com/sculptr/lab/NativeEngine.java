package com.sculptr.lab;

public class NativeEngine {
    static {
        System.loadLibrary("sculptr-native");
    }

    /**
     * Generates a secure AES-256 key in the native layer.
     * This is significantly harder to reverse-engineer than JS/TS.
     */
    public native String generateSecureKey();

    /**
     * Calculates CNS Fatigue using a native algorithm.
     * Protects the Elite Growth Protocol logic from static analysis.
     */
    public native double calculateCNSFatigue(double[] velocityTrend);
}
