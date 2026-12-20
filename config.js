// Cloudflare Worker endpoint for the 100NI learning API.
window.NI_CONFIG = {
  apiUrl: "https://100ni-ai.y100niii.workers.dev/api/learning",
  // Direct Android APK download. Set this to the hosted 100NI.apk URL
  // (for example a GitHub Release asset) and the Download app button will
  // start the download immediately. Empty = one-tap PWA install prompt.
  apkUrl: "https://github.com/100nii/speak-english/releases/latest/download/100NI.apk"
};
