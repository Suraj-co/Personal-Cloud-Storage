#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SERVER_DIR = path.join(ROOT, 'server');

console.log('\n🚀 CloudVault Setup\n' + '='.repeat(40));

// 1. Copy .env.example -> server/.env if not exists
const envSrc = path.join(ROOT, '.env.example');
const envDst = path.join(SERVER_DIR, '.env');

if (!fs.existsSync(envDst)) {
  if (fs.existsSync(envSrc)) {
    fs.copyFileSync(envSrc, envDst);
    console.log('✅ Created server/.env from .env.example');
    console.log('   ⚠️  Please edit server/.env and fill in your API keys');
  }
} else {
  console.log('ℹ️  server/.env already exists');
}

// 2. Check Node version
const [major] = process.version.replace('v', '').split('.').map(Number);
if (major < 18) {
  console.error(`❌ Node.js 18+ required. Current: ${process.version}`);
  process.exit(1);
} else {
  console.log(`✅ Node.js ${process.version} detected`);
}

// 3. Check if server node_modules exist
if (!fs.existsSync(path.join(SERVER_DIR, 'node_modules'))) {
  console.log('⚠️  Run: npm run install:all  to install all dependencies');
} else {
  console.log('✅ Server dependencies installed');
}

// 4. Check client node_modules
const clientDir = path.join(ROOT, 'client');
if (!fs.existsSync(path.join(clientDir, 'node_modules'))) {
  console.log('⚠️  Client dependencies not installed. Run: npm run install:all');
} else {
  console.log('✅ Client dependencies installed');
}

console.log('\n' + '='.repeat(40));
console.log('📋 Next steps:');
console.log('  1. Edit server/.env with your API keys');
console.log('  2. Start MongoDB (local or Atlas)');
console.log('  3. Run: npm run dev');
console.log('\n🔗 Services:');
console.log('  Frontend → http://localhost:5173');
console.log('  Backend  → http://localhost:5000');
console.log('  Health   → http://localhost:5000/health\n');
