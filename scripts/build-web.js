// Copies the web app into www/ so Capacitor can package it.
const fs = require('fs');
fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www', { recursive: true });
for (const f of ['index.html', 'css', 'js']) fs.cpSync(f, `www/${f}`, { recursive: true });
console.log('Web files copied to www/');
