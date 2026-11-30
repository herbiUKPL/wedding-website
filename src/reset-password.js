// For when every admin has lost their password. Run on the server, then restart the website:
//   docker exec wedding node src/reset-password.js            lists the admins
//   docker exec wedding node src/reset-password.js "Alex"     gives Alex a new random password
//   docker restart wedding
import crypto from 'node:crypto';
import { accounts } from './accounts.js';

await accounts.init({});
const name = process.argv[2];
const list = accounts.admins();
if (!name) {
  console.log(list.length ? `Admins: ${list.map((a) => a.name).join(', ')}` : 'No admins yet: open /setup to create one.');
  process.exit(0);
}
const admin = list.find((a) => a.name.toLowerCase() === name.toLowerCase() || a.id === name.toLowerCase());
if (!admin) {
  console.error(`No admin called "${name}". Admins: ${list.map((a) => a.name).join(', ')}`);
  process.exit(1);
}
const words = Array.from({ length: 4 }, () => crypto.randomBytes(3).toString('hex'));
const password = words.join('-');
await accounts.updateAdmin(admin.id, { password });
// Whoever had the password may still be signed in elsewhere: sign every admin out.
await accounts.rotateSessions();
console.log(`New password for ${admin.name}: ${password}\nEvery admin has been signed out. Restart the website now (docker restart wedding), then sign in and change it in Settings.`);
