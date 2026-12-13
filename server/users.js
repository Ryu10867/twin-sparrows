// Shop-owner tools for customer accounts. Run from the website folder:
//   node server/users.js list                       every customer, newest first
//   node server/users.js reset <email or mobile>    give them a new temporary password (signs them out everywhere)
//   node server/users.js remove <email or mobile>   delete the account
//   node server/users.js test-email                 send a sample alert to check the email settings
const crypto = require('crypto');
const S = require('./store');

const [cmd, arg] = process.argv.slice(2);
const IST = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : '—');

function find(list) {
  if (!arg) { console.log('Give an email address or mobile number, e.g.  node server/users.js reset 98765 43210'); process.exit(1); }
  const u = S.users.findBy(list, arg);
  if (!u) { console.log(`No customer with "${arg}".`); process.exit(1); }
  return u;
}

(async () => {
  if (cmd === 'list') {
    const list = S.users.all().sort((a, b) => b.created.localeCompare(a.created));
    if (!list.length) return console.log('No customer accounts yet.');
    console.table(list.map((u) => ({ Name: u.name, Email: u.email, Mobile: S.prettyPhone(u.phone), Joined: IST(u.created), 'Last sign-in': IST(u.lastLogin), 'Sign-ins': u.logins || 0 })));
    console.log(`${list.length} customer${list.length > 1 ? 's' : ''}.`);
  } else if (cmd === 'reset') {
    const list = S.users.all();
    const u = find(list);
    const temp = crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x');
    u.hash = await S.hashPassword(temp);
    S.users.save(list);
    S.sessions.removeUser(u.id);
    console.log(`New password for ${u.name} (${u.email}):  ${temp}\nSend it to them on WhatsApp. They can sign in with it straight away.`);
  } else if (cmd === 'remove') {
    const list = S.users.all();
    const u = find(list);
    S.users.save(list.filter((x) => x.id !== u.id));
    S.sessions.removeUser(u.id);
    console.log(`Removed ${u.name} (${u.email}).`);
  } else if (cmd === 'test-email') {
    const { sendTest } = require('./notify');
    try { console.log(`Test alert sent to ${await sendTest()}. Check that inbox (and its spam folder).`); }
    catch (err) { console.log(`Could not send: ${err.message}`); process.exit(1); }
  } else {
    console.log('Usage: node server/users.js list | reset <email or mobile> | remove <email or mobile> | test-email');
  }
})();
