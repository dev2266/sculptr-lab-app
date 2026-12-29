package com.sculptr.lab;

import android.content.Context;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import androidx.security.crypto.EncryptedSharedPreferences;
import androidx.security.crypto.MasterKey;
import java.io.IOException;
import java.security.GeneralSecurityException;

public class SecurityVault {
    private static final String MASTER_KEY_ALIAS = "_elite_growth_master_key_";

    /**
     * Initializes a Hardware-Backed Master Key in the TEE (Trusted Execution Environment).
     * This key never leaves the hardware and cannot be extracted by software-based exploits.
     */
    public static MasterKey getHardwareMasterKey(Context context) throws GeneralSecurityException, IOException {
        return new MasterKey.Builder(context, MASTER_KEY_ALIAS)
                .setKeyGenParameterSpec(new KeyGenParameterSpec.Builder(
                        MASTER_KEY_ALIAS,
                        KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                        .setKeySize(256)
                        .setUserAuthenticationRequired(false) // Can be set to true for biometric requirement
                        .build())
                .build();
    }

    /**
     * Creates Encrypted SharedPreferences for storing sensitive biometric data at-rest.
     */
    public static android.content.SharedPreferences getEncryptedPrefs(Context context) throws GeneralSecurityException, IOException {
        MasterKey masterKey = getHardwareMasterKey(context);
        return EncryptedSharedPreferences.create(
                context,
                "elite_growth_vault",
                masterKey,
                EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
                EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        );
    }
}
