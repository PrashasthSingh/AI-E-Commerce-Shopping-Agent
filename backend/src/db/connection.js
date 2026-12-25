const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.NODE_ENV === 'test' ? ':memory:' : path.join(__dirname, '../../database.sqlite');
const db = new sqlite3.Database(dbPath);

// Promisified database helpers
const rawRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

const rawGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
};

const rawAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
};

const rawExec = (sql) => {
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
};

// SQLite transactions belong to the connection. Queue whole transactions and
// standalone queries together so other requests cannot join a pending commit.
let tail = Promise.resolve();
function enqueue(task) {
  const result = tail.then(task);
  tail = result.catch(() => {});
  return result;
}
const run = (...args) => enqueue(() => rawRun(...args));
const get = (...args) => enqueue(() => rawGet(...args));
const all = (...args) => enqueue(() => rawAll(...args));
const exec = (...args) => enqueue(() => rawExec(...args));

function transaction(work) {
  return enqueue(async () => {
    await rawExec('BEGIN IMMEDIATE');
    try {
      const result = await work(rawRun);
      await rawExec('COMMIT');
      return result;
    } catch (error) {
      await rawExec('ROLLBACK');
      throw error;
    }
  });
}

const seedInitialData = async () => {
  const products = [
    ['P001', 'Wireless Over-Ear Headphones', 'Active noise cancelling wireless headphones with 30-hour battery life.', 'audio', 1599, 'INR', 4.6, 1240, 10],
    ['P002', 'BassBoost Bluetooth Earbuds', 'Compact true wireless earbuds with deep bass and IPX5 water resistance.', 'audio', 1199, 'INR', 4.3, 850, 15],
    ['P003', 'StudioPro Wired Headphones', 'High-fidelity monitor headphones with 50mm neodymium drivers.', 'audio', 2499, 'INR', 4.8, 520, 5],
    ['P004', 'Smart Fitness Watch Series V', 'AMOLED display smartwatch with heart rate, SpO2, and GPS tracking.', 'wearables', 1899, 'INR', 4.4, 980, 8],
    ['P005', 'RGB Mechanical Gaming Keyboard', 'Tactile mechanical switches with customizable per-key RGB backlighting.', 'accessories', 1799, 'INR', 4.7, 610, 12],
    ['P006', 'Ergonomic Wireless Mouse', 'Precision optical mouse with multi-device bluetooth connectivity.', 'accessories', 899, 'INR', 4.2, 430, 20]
  ];

  for (const p of products) {
    await run(
      `INSERT OR IGNORE INTO products (id, name, description, category, price, currency, rating, review_count, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p
    );
  }

  const policies = [
    ['POL_MAX_AMOUNT', 'maximum_transaction_amount', '2000', 1],
    ['POL_MAX_QTY', 'maximum_quantity', '2', 1],
    ['POL_APPROVAL_REQ', 'approval_required', 'true', 1]
  ];
  for (const pol of policies) {
    await run(
      `INSERT OR IGNORE INTO policies (id, name, value, enabled) VALUES (?, ?, ?, ?)`,
      pol
    );
  }
};

let initPromise = null;
const initDb = async () => {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await exec(schemaSql);
    await seedInitialData();
    console.log('[DB] Database initialized successfully.');
  })();

  return initPromise;
};

// Start initial setup
initDb().catch((err) => {
  console.error('[DB] Initialization error:', err);
});

module.exports = {
  db,
  run,
  get,
  all,
  exec,
  initDb,
  transaction,
};
