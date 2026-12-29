#include <jni.h>
#include <string>
#include <vector>
#include <numeric>
#include <cmath>

extern "C" JNIEXPORT jstring JNICALL
Java_com_sculptr_lab_NativeEngine_generateSecureKey(
        JNIEnv* env,
        jobject /* this */) {
    // Simulated AES-256 Key Generation in Native Layer
    // In a real app, this would use a secure random source and complex derivation
    std::string key = "ELITE_GROWTH_PROTOCOL_SECURE_KEY_256";
    return env->NewStringUTF(key.c_str());
}

extern "C" JNIEXPORT jdouble JNICALL
Java_com_sculptr_lab_NativeEngine_calculateCNSFatigue(
        JNIEnv* env,
        jobject /* this */,
        jdoubleArray velocityTrend) {
    // Advanced CNS Fatigue Algorithm in Native Layer
    // Harder to reverse-engineer than JS/TS
    jsize len = env->GetArrayLength(velocityTrend);
    jdouble* body = env->GetDoubleArrayElements(velocityTrend, 0);

    double sum = 0;
    for (int i = 0; i < len; i++) {
        sum += body[i];
    }
    
    double mean = sum / len;
    double variance = 0;
    for (int i = 0; i < len; i++) {
        variance += pow(body[i] - mean, 2);
    }
    
    double stdDev = sqrt(variance / len);
    
    env->ReleaseDoubleArrayElements(velocityTrend, body, 0);
    
    // Complex logic to determine fatigue based on trend volatility
    return mean + (stdDev * 1.5);
}
