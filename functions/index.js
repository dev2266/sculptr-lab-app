const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { google } = require("googleapis");
const admin = require("firebase-admin");

admin.initializeApp();

exports.verifySubscription = onCall(async (request) => {
  // 1. Verify User is Authenticated
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be logged in.");
  }

  const { purchaseToken, subscriptionId, packageName } = request.data;

  // 2. Initialize Google Play Developer API
  const auth = new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/androidpublisher"],
  });
  const playDeveloperApi = google.androidpublisher({ version: "v3", auth });

  try {
    // 3. Verify Purchase with Google
    const response = await playDeveloperApi.subscriptions.get({
      packageName,
      subscriptionId,
      token: purchaseToken,
    });

    // 4. Check if Subscription is Active (expiryTime > now)
    const expiryTimeMillis = parseInt(response.data.expiryTimeMillis);
    if (expiryTimeMillis > Date.now()) {
      // 5. Grant "Elite" Status in Firestore
      await admin.firestore().collection("users").doc(request.auth.uid).update({
        isElite: true,
        subscriptionExpiry: admin.firestore.Timestamp.fromMillis(expiryTimeMillis),
      });
      return { success: true, message: "Elite Tier Activated" };
    }

    return { success: false, message: "Subscription Expired" };
  } catch (error) {
    throw new HttpsError("internal", "Verification failed: " + error.message);
  }
});
