/* AeroGuard local data layer — browser-only, no server connection.
   Roles are organizational labels, not secure authentication boundaries. */
(function (global) {
  'use strict';
  const STORAGE_KEY = 'aeroguard-local-db';
  const VERSION = 1;
  const now = () => new Date().toISOString();
  const id = () => (global.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'ag-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (raw && raw.version === VERSION && Array.isArray(raw.users) && Array.isArray(raw.attempts)) return raw;
    } catch (error) { console.warn('AeroGuard local database could not be read.', error); }
    return { version: VERSION, createdAt: now(), updatedAt: now(), activeUserId: null, users: [], attempts: [] };
  }
  let db = read();

  function write() {
    db.updatedAt = now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch (error) {
      console.error('AeroGuard local database write failed.', error);
      throw new Error('Cihaz depolama alanına yazılamadı. Yedek alıp kullanılabilir alanı kontrol edin.');
    }
  }
  function cleanName(value) {
    const name = String(value || '').trim().replace(/\s+/g, ' ');
    if (!name || name.length > 80) throw new Error('Ad soyad 1–80 karakter olmalıdır.');
    return name;
  }
  function publicUser(user) {
    if (!user) return null;
    return { id: user.id, name: user.name, role: user.role, createdAt: user.createdAt, active: user.id === db.activeUserId };
  }
  function ensureDefaultUser() {
    if (!db.users.length) {
      const user = { id: id(), name: 'Yerel Yönetici', role: 'admin', createdAt: now(), updatedAt: now() };
      db.users.push(user);
      db.activeUserId = user.id;
      write();
    } else if (!db.users.some(user => user.id === db.activeUserId)) {
      db.activeUserId = db.users[0].id;
      write();
    }
  }
  function currentUser() { return publicUser(db.users.find(user => user.id === db.activeUserId)); }
  function listUsers() { return db.users.map(publicUser); }
  function createUser(name, role) {
    const allowed = ['student', 'instructor', 'admin'];
    if (!allowed.includes(role)) throw new Error('Geçersiz kullanıcı rolü.');
    const user = { id: id(), name: cleanName(name), role, createdAt: now(), updatedAt: now() };
    db.users.push(user);
    write();
    return publicUser(user);
  }
  function updateUser(userId, changes) {
    const user = db.users.find(item => item.id === userId);
    if (!user) throw new Error('Kullanıcı bulunamadı.');
    if (changes.name !== undefined) user.name = cleanName(changes.name);
    if (changes.role !== undefined) {
      if (!['student', 'instructor', 'admin'].includes(changes.role)) throw new Error('Geçersiz kullanıcı rolü.');
      user.role = changes.role;
    }
    user.updatedAt = now();
    write();
    return publicUser(user);
  }
  function deleteUser(userId) {
    if (db.users.length <= 1) throw new Error('Son kullanıcı silinemez.');
    if (userId === db.activeUserId) throw new Error('Aktif kullanıcıyı silmeden önce başka bir kullanıcıya geçin.');
    if (db.attempts.some(attempt => attempt.userId === userId)) throw new Error('Sınav geçmişi bulunan kullanıcı silinemez. Önce yedek alın; geçmiş kayıtlar korunur.');
    db.users = db.users.filter(user => user.id !== userId);
    write();
    return true;
  }
  function setActiveUser(userId) {
    if (!db.users.some(user => user.id === userId)) throw new Error('Kullanıcı bulunamadı.');
    db.activeUserId = userId;
    write();
    return currentUser();
  }
  function addAttempt(record) {
    const user = db.users.find(item => item.id === db.activeUserId);
    if (!user) throw new Error('Aktif yerel kullanıcı bulunamadı.');
    const entry = {
      id: id(), userId: user.id, userName: user.name,
      date: record.date || now(), status: record.status || 'Tamamlandı',
      total: Number(record.total) || 0, answered: Number(record.answered) || 0,
      correct: Number(record.correct) || 0, wrong: Number(record.wrong) || 0,
      blank: Number(record.blank) || 0, score: Number(record.score) || 0,
      seconds: Number(record.seconds) || 0, marked: Number(record.marked) || 0, questionDetails: Array.isArray(record.questionDetails) ? record.questionDetails : [], createdAt: now()
    };
    db.attempts.push(entry);
    write();
    return { ...entry };
  }
  function listAttempts(userId) {
    return db.attempts.filter(item => !userId || item.userId === userId)
      .slice().sort((a, b) => new Date(b.date) - new Date(a.date)).map(item => ({ ...item }));
  }
  function migrateLegacyAttempts(records) {
    if (!Array.isArray(records) || !records.length) return 0;
    const user = db.users.find(item => item.id === db.activeUserId);
    if (!user) return 0;
    const existing = new Set(db.attempts.map(item => item.legacyKey).filter(Boolean));
    let added = 0;
    records.forEach((record, index) => {
      const key = [record.date || '', record.total || 0, record.correct || 0, record.wrong || 0, record.status || '', index].join('|');
      if (existing.has(key)) return;
      db.attempts.push({
        id: id(), userId: user.id, userName: user.name, legacyKey: key,
        date: record.date || now(), status: record.status || 'Tamamlandı',
        total: Number(record.total) || 0, answered: Number(record.answered) || ((Number(record.correct) || 0) + (Number(record.wrong) || 0)),
        correct: Number(record.correct) || 0, wrong: Number(record.wrong) || 0,
        blank: Number(record.blank) || 0, score: Number(record.score) || 0,
        seconds: Number(record.seconds) || 0, createdAt: now()
      });
      existing.add(key); added++;
    });
    if (added) write();
    return added;
  }
  function exportBackup() {
    const payload = { app: 'AeroGuard', format: 'aeroguard-local-backup', version: VERSION, exportedAt: now(), database: db };
    return JSON.stringify(payload, null, 2);
  }
  function importBackup(json) {
    let payload;
    try { payload = typeof json === 'string' ? JSON.parse(json) : json; }
    catch (_) { throw new Error('Yedek dosyası okunamadı.'); }
    if (!payload || payload.format !== 'aeroguard-local-backup' || !payload.database ||
        !Array.isArray(payload.database.users) || !Array.isArray(payload.database.attempts)) {
      throw new Error('Bu dosya geçerli bir AeroGuard yerel yedeği değil.');
    }
    const users = payload.database.users;
    if (!users.length || !users.every(user => user.id && user.name && ['student','instructor','admin'].includes(user.role))) {
      throw new Error('Yedekteki kullanıcı kayıtları geçersiz.');
    }
    if (!payload.database.attempts.every(item => item.id && item.userId && users.some(user => user.id === item.userId))) {
      throw new Error('Yedekteki sınav kayıtları geçersiz.');
    }
    const previous = db;
    db = { version: VERSION, createdAt: payload.database.createdAt || now(), updatedAt: now(),
      activeUserId: users.some(user => user.id === payload.database.activeUserId) ? payload.database.activeUserId : users[0].id,
      users: users, attempts: payload.database.attempts };
    try { write(); } catch (error) { db = previous; throw error; }
    return { users: db.users.length, attempts: db.attempts.length };
  }

  // Storage restrictions or a full browser quota must not prevent the training UI from starting.
  try { ensureDefaultUser(); }
  catch (error) { console.error('AeroGuard local profile initialization failed; continuing with in-memory data.', error); }
  global.AeroGuardLocalDB = Object.freeze({
    version: VERSION, currentUser, listUsers, createUser, updateUser, deleteUser,
    setActiveUser, addAttempt, listAttempts, migrateLegacyAttempts,
    exportBackup, importBackup, getSummary: () => ({
      users: db.users.length, attempts: db.attempts.length,
      students: db.users.filter(user => user.role === 'student').length,
      instructors: db.users.filter(user => user.role === 'instructor').length
    })
  });
})(window);
