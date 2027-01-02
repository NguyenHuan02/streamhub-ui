const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist', 'streamhub-ui', 'browser');

if (!fs.existsSync(distDir)) {
  console.error('Dist directory does not exist: ' + distDir);
  process.exit(1);
}

// Tier 1: Deep obfuscation for normal application chunks (<= 300 KB)
const deepOptions = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.45,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: true,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: true,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 8,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayCallsTransformThreshold: 0.75,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersParametersMaxCount: 3,
  stringArrayWrappersType: 'function',
  stringArrayThreshold: 0.75,
  transformObjectKeys: true,
  unicodeEscapeSequence: false
};

// Tier 2: Fast, zero-lag strong obfuscation for large chunks (> 300 KB)
// Prevents multi-minute builds and 30MB+ browser freeze while scrambling identifiers & strings
const fastLargeChunkOptions = {
  compact: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: true,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: false,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: false,
  stringArray: true,
  stringArrayCallsTransform: false,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersType: 'variable',
  stringArrayThreshold: 0.75,
  transformObjectKeys: false,
  unicodeEscapeSequence: false
};

const LARGE_CHUNK_THRESHOLD_BYTES = 300 * 1024; // 300 KB

function obfuscateDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      obfuscateDirectory(fullPath);
    } else if (file.endsWith('.map')) {
      // Never leave source maps in production dist
      fs.unlinkSync(fullPath);
      console.log(`🧹 Removed source map: ${file}`);
    } else if (file.endsWith('.js') && !file.includes('polyfills') && !file.includes('scripts')) {
      const isLarge = stat.size > LARGE_CHUNK_THRESHOLD_BYTES;
      const tier = isLarge ? 'FAST-LARGE' : 'DEEP';
      console.log(`🔒 Obfuscating [${tier}] (${(stat.size / 1024).toFixed(1)} KB): ${file}`);
      const code = fs.readFileSync(fullPath, 'utf8');
      try {
        const obfuscatedResult = JavaScriptObfuscator.obfuscate(
          code,
          isLarge ? fastLargeChunkOptions : deepOptions
        );
        const out = obfuscatedResult.getObfuscatedCode();
        fs.writeFileSync(fullPath, out, 'utf8');
        console.log(`✅ Done (${(Buffer.byteLength(out, 'utf8') / 1024).toFixed(1)} KB): ${file}`);
      } catch (err) {
        console.error(`❌ Failed to obfuscate ${file}:`, err.message);
        process.exit(1);
      }
    }
  }
}

console.log('🚀 Starting Tiered JavaScript Obfuscation...');
obfuscateDirectory(distDir);
console.log('🎉 All JavaScript bundles have been completely scrambled and obfuscated!');
