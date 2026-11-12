const fs = require('fs');
const path = require('path');
const { saathiWidget } = require('../server/views/saathi');
const root = path.join(__dirname, '..');
const widget = saathiWidget();
const previous = /<link rel="stylesheet" href="\/saathi\.css"><aside class="saathi-widget"[\s\S]*?<script src="\/saathi\.js" defer><\/script>/;
for (const name of ['login', 'register', 'forgot-password', 'reset-password', 'dashboard', 'onboard', 'privacy', 'terms']) {
  const file = path.join(root, 'public', name + '.html');
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('</body>')) throw new Error('Missing body end: ' + name);
  fs.writeFileSync(file, previous.test(html) ? html.replace(previous, widget) : html.replace('</body>', widget + '</body>'));
}
console.log('Updated BTech Saathi on the existing student and public account pages.');
