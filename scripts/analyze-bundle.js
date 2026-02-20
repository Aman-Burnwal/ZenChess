/**
 * Bundle size analysis script
 * Run: node scripts/analyze-bundle.js
 */

const fs = require('fs');
const path = require('path');

const BUNDLE_PATH = 'android/app/src/main/assets/index.android.bundle';
const ANALYSIS_OUTPUT = 'bundle-analysis.json';

function analyzeBundle() {
  if (!fs.existsSync(BUNDLE_PATH)) {
    console.log('Bundle not found. Build first: npm run build:android:debug');
    return;
  }

  const bundleStats = fs.statSync(BUNDLE_PATH);
  const bundleSizeKB = bundleStats.size / 1024;
  const bundleSizeMB = bundleSizeKB / 1024;

  console.log('\n=== ZENCHESS BUNDLE ANALYSIS ===\n');
  console.log(
    `Bundle Size: ${bundleSizeKB.toFixed(2)} KB (${bundleSizeMB.toFixed(
      2,
    )} MB)`,
  );

  // Estimate final APK size
  // Base RN APK ~8MB + JS bundle + assets
  const estimatedAPK = 8 + bundleSizeMB;
  console.log(`Estimated APK Size: ~${estimatedAPK.toFixed(2)} MB\n`);

  // Target check
  const TARGET_SIZE_MB = 15;
  if (estimatedAPK <= TARGET_SIZE_MB) {
    console.log(`✓ TARGET MET: Under ${TARGET_SIZE_MB}MB`);
  } else {
    console.log(
      `✗ TARGET MISSED: Need to reduce by ${(
        estimatedAPK - TARGET_SIZE_MB
      ).toFixed(2)}MB`,
    );
  }

  // Save analysis
  const analysis = {
    timestamp: new Date().toISOString(),
    bundleSizeBytes: bundleStats.size,
    bundleSizeKB: bundleSizeKB.toFixed(2),
    bundleSizeMB: bundleSizeMB.toFixed(2),
    estimatedAPKMB: estimatedAPK.toFixed(2),
    targetMet: estimatedAPK <= TARGET_SIZE_MB,
  };

  fs.writeFileSync(ANALYSIS_OUTPUT, JSON.stringify(analysis, null, 2));
  console.log(`\nAnalysis saved to: ${ANALYSIS_OUTPUT}`);
}

analyzeBundle();
