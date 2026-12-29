package com.sculptr.lab;

import java.util.HashMap;
import java.util.Map;

public class AnatomyEngine {
    private static final Map<String, String> ANATOMY_HASH_MAP = new HashMap<>();

    static {
        // Pre-compiled Hash Map for anatomical synonyms.
        // Prevents "String Injection" attacks in the search bar.
        ANATOMY_HASH_MAP.put("teardrop", "v_medialis_hash_7f2a");
        ANATOMY_HASH_MAP.put("lats", "l_dorsi_hash_9b1c");
        ANATOMY_HASH_MAP.put("pecs", "p_major_hash_3d4e");
        ANATOMY_HASH_MAP.put("delts", "d_anterior_hash_5f6g");
    }

    public static String getHashedSynonym(String input) {
        if (input == null) return null;
        return ANATOMY_HASH_MAP.get(input.toLowerCase().trim());
    }
}
