'use strict';

// Gera a pasta dist/ com o front-end estático (usada no deploy para o GitHub Pages).
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const version = process.env.APP_VERSION || 'dev';

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.copyFileSync(path.join(root, 'src', 'tasks.js'), path.join(dist, 'tasks.js'));
fs.writeFileSync(path.join(dist, 'version'), JSON.stringify({ version }));

console.log(`Front-end gerado em dist/ (versão ${version})`);
