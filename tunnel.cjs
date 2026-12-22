// Starts the local server and a Cloudflare quick tunnel (HTTPS).
// Prints the public link for phones and copies it to the clipboard.
const { spawn } = require('node:child_process');
const path = require('node:path');

const dir = __dirname;
const server = spawn(process.execPath, [path.join(dir, 'server.cjs'), '--no-open'], { stdio: 'inherit' });
const cf = spawn(path.join(dir, 'tools', 'cloudflared.exe'),
  ['tunnel', '--url', 'http://127.0.0.1:8765', '--no-autoupdate'],
  { stdio: ['ignore', 'pipe', 'inherit'] });

let announced = false;
let buf = '';
cf.stdout.on('data', chunk => {
  buf += chunk;
  const m = buf.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
  if (m && !announced) {
    announced = true;
    const url = m[0];
    console.log('\n========================================');
    console.log('  Ссылка для телефона (HTTPS):');
    console.log('  ' + url);
    console.log('========================================\n');
    const clip = spawn('clip.exe', [], { stdio: ['pipe', 'ignore', 'ignore'] });
    clip.stdin.end(url);
    spawn('cmd.exe', ['/c', 'start', '', url], { stdio: 'ignore', windowsHide: true });
  }
});

function shutdown() {
  try { server.kill(); } catch {}
  try { cf.kill(); } catch {}
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
cf.on('exit', code => { if (code !== 0 && !announced) console.error('cloudflared завершился с кодом', code); });
server.on('exit', code => { if (code) shutdown(); });
