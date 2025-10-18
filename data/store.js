// data/store.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  ROSTER: 'roster',          // [{id,name,number,class,guardians:[emails]}]
  QUEUE: 'queue',            // active queue entries (not loaded)
  LOG: 'pickupLog',          // loaded entries for 'today'
  GUESTS: 'guests'           // [{parentEmail, guestName, date, qr}]
};

export function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cycleSpot(nextFrom = 1, active = []) {
  const spots = [1, 2, 3, 4];
  const used = active.map(x => x.spot);
  for (let s of spots) { if (!used.includes(s)) return s; }
  // all used: repeat 1..4
  return spots[(Math.max(...used) % 4)];
}

export async function getRoster() {
  const raw = await AsyncStorage.getItem(KEYS.ROSTER);
  return raw ? JSON.parse(raw) : [];
}

export async function setRoster(list) {
  await AsyncStorage.setItem(KEYS.ROSTER, JSON.stringify(list));
}

export async function importCSV(text) {
  // very simple CSV: name,number,class,guardian_emails (semicolon/pipe/comma separated inside the last column)
  const lines = text.split(/\r?\n/).filter(l => l.trim().length);
  const header = lines.shift();
  const out = [];
  let id = 1;
  for (const line of lines) {
    const cols = line.split(','); // basic parsing
    if (cols.length < 4) continue;
    const guardiansRaw = cols.slice(3).join(','); // allow commas in the guardians field
    out.push({
      id: id++,
      name: cols[0].trim(),
      number: cols[1].trim(),
      class: cols[2].trim(),
      guardians: guardiansRaw
        .split(/[,;|]/)
        .map(e => e.trim().toLowerCase())
        .filter(Boolean)
    });
  }
  await setRoster(out);
  return out.length;
}

export async function linkStudentsByGuardian(email) {
  const roster = await getRoster();
  const e = (email || '').toLowerCase();
  return roster.filter(s => (s.guardians || []).includes(e));
}

export async function getQueue() {
  const raw = await AsyncStorage.getItem(KEYS.QUEUE);
  return raw ? JSON.parse(raw) : [];
}
export async function setQueue(list) {
  await AsyncStorage.setItem(KEYS.QUEUE, JSON.stringify(list));
}

export async function getLog() {
  const raw = await AsyncStorage.getItem(KEYS.LOG);
  const d = raw ? JSON.parse(raw) : {};
  const t = todayStr();
  return d[t] || [];
}
export async function pushLog(entry) {
  const raw = await AsyncStorage.getItem(KEYS.LOG);
  const d = raw ? JSON.parse(raw) : {};
  const t = todayStr();
  d[t] = d[t] || [];
  d[t].push(entry);
  await AsyncStorage.setItem(KEYS.LOG, JSON.stringify(d));
}

export async function clearQueueAndLog() {
  await setQueue([]);
  // keep per-day logs; only clear active queue
}

// ✅ add `mode` to queue entries
export async function addToQueue({ parentEmail, students, isGuest = false, guestName = null, mode = 'car' }) {
  const active = await getQueue();
  const spot = cycleSpot(1, active);
  const id = Date.now();
  const entry = {
    id,
    parentEmail,
    students,
    spot,
    isGuest,
    guestName,
    mode, // <— persisted so staff UI can show it
    loaded: false,
    timestamp: new Date().toISOString()
  };
  await setQueue([...active, entry]);
  return entry;
}

export async function markLoaded(id) {
  const q = await getQueue();
  const found = q.find(x => x.id === id);
  const rest = q.filter(x => x.id !== id);
  await setQueue(rest);
  if (found) await pushLog({ ...found, loadedAt: new Date().toISOString() });
}

export async function getGuests() {
  const raw = await AsyncStorage.getItem(KEYS.GUESTS);
  return raw ? JSON.parse(raw) : [];
}
export async function addGuest({ parentEmail, guestName, date, qr }) {
  const list = await getGuests();
  list.push({ parentEmail, guestName, date, qr });
  await AsyncStorage.setItem(KEYS.GUESTS, JSON.stringify(list));
}
export async function guestsForToday() {
  const list = await getGuests();
  const t = todayStr();
  return list.filter(g => g.date === t);
}
