const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist', 'streamhub-ui', 'browser');

if (!fs.existsSync(distDir)) {
  console.error('Dist directory does not exist: ' + distDir);
  process.exit(1);
}

const obfuscatorOptions = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.75,
  deadCodeInjection: true,
  deadCodeInjectionThreshold: 0.4,
  debugProtection: true,
  debugProtectionInterval: 2000,
  disableConsoleOutput: true,
  identifierNamesGenerator: 'hexadecimal',
  log: false,
  numbersToExpressions: true,
  renameGlobals: false,
  selfDefending: true,
  simplify: true,
  splitStrings: true,
  splitStringsChunkLength: 5,
  stringArray: true,
  stringArrayCallsTransform: true,
  stringArrayCallsTransformThreshold: 0.75,
  stringArrayEncoding: ['base64'],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 2,
  stringArrayWrappersChainedCalls: true,
  stringArrayWrappersParametersMaxCount: 4,
  stringArrayWrappersType: 'function',
  stringArrayThreshold: 0.75,
  transformObjectKeys: true,
  unicodeEscapeSequence: false
};

function obfuscateDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      obfuscateDirectory(fullPath);
    } else if (file.endsWith('.js') && !file.includes('polyfills') && !file.includes('scripts')) {
      console.log(`🔒 Obfuscating: ${file}`);
      const code = fs.readFileSync(fullPath, 'utf8');
      try {
        const obfuscatedResult = JavaScriptObfuscator.obfuscate(code, obfuscatorOptions);
        fs.writeFileSync(fullPath, obfuscatedResult.getObfuscatedCode(), 'utf8');
        console.log(`✅ Obfuscated: ${file}`);
      } catch (err) {
        console.error(`❌ Failed to obfuscate ${file}:`, err.message);
      }
    }
  }
}

console.log('🚀 Starting Deep JavaScript Obfuscation...');
obfuscateDirectory(distDir);
console.log('🎉 All JavaScript bundles have been completely scrambled and obfuscated!');
