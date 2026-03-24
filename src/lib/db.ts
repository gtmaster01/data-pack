import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    initSchema(_db);
  }
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL DEFAULT 'Viewer',
      status TEXT NOT NULL DEFAULT 'Active'
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      owner_id INTEGER REFERENCES users(id),
      token TEXT UNIQUE NOT NULL,
      config TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS data_items (
      id TEXT PRIMARY KEY,
      workflow_id TEXT NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
      data TEXT NOT NULL DEFAULT '{}',
      locked_until TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_data_items_workflow ON data_items(workflow_id);
    CREATE INDEX IF NOT EXISTS idx_workflows_token ON workflows(token);
  `);

  // Seed users if empty
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get() as any;
  if (count.c === 0) {
    const insertUser = db.prepare('INSERT INTO users (id, name, email, role, status) VALUES (?, ?, ?, ?, ?)');
    insertUser.run(1, 'admin', 'admin@datapack.internal', 'Super Admin', 'Active');
  }

  // Seed workflows if empty
  const wfCount = db.prepare('SELECT COUNT(*) as c FROM workflows').get() as any;
  if (wfCount.c === 0) {
    const insertWf = db.prepare('INSERT INTO workflows (id, name, description, active, owner_id, token, config) VALUES (?, ?, ?, ?, ?, ?, ?)');

    insertWf.run('w1', 'Založení klienta - Kreditní karta',
      'Proces pro schválení a vydání nové kreditní karty typu Premium', 1, 1,
      'dpk_w1_live',
      JSON.stringify({
        inputs: [
          { id: 'i1', name: 'Měsíční příjem (CZK)', type: 'int', mandatory: true, defaultValue: '45000' },
          { id: 'i2', name: 'Typ zaměstnání', type: 'string', mandatory: true, defaultValue: 'Zaměstnanec' },
          { id: 'i3', name: 'Požadovaný limit', type: 'int', mandatory: false, defaultValue: '50000' },
        ],
        outputs: [
          { id: 'o1', name: 'Credit Score Result', type: 'json' },
          { id: 'o2', name: 'Contract PDF URL', type: 'string' },
        ],
        tags: [
          { label: '1IB', color: 'blue' },
          { label: 'CEB', color: 'cyan' },
          { label: 'KK', color: 'grape' },
        ],
        apiPayloadJson: '',
        triggerMethod: '',
        triggerUrl: '',
        triggerAuthHeader: '',
        triggerBody: '',
      })
    );

    insertWf.run('w2', 'Založení klienta - Spořicí účet',
      'Otevření spořicího účtu s úrokem 4.5% p.a. a bonusovými funkcemi', 1, 1,
      'dpk_w2_live',
      JSON.stringify({
        inputs: [
          { id: 'i1', name: 'Počáteční vklad (CZK)', type: 'int', mandatory: true, defaultValue: '1000' },
          { id: 'i2', name: 'Měna účtu', type: 'string', mandatory: true, defaultValue: 'CZK' },
          { id: 'i3', name: 'Marketingový souhlas', type: 'boolean', mandatory: false, defaultValue: 'true' },
        ],
        outputs: [
          { id: 'o1', name: 'Account Number', type: 'string' },
          { id: 'o2', name: 'IBAN', type: 'string' },
        ],
        tags: [{ label: 'SPORICI UCET', color: 'teal' }],
        apiPayloadJson: '',
        triggerMethod: '',
        triggerUrl: '',
        triggerAuthHeader: '',
        triggerBody: '',
      })
    );

    // Seed 15 data items for w1 (simulating external ingest)
    const insertItem = db.prepare('INSERT INTO data_items (id, workflow_id, data) VALUES (?, ?, ?)');
    const sampleData = JSON.stringify({
      'Měsíční příjem (CZK)': '45000',
      'Typ zaměstnání': 'Zaměstnanec',
      'Požadovaný limit': '50000',
    });
    for (let i = 0; i < 15; i++) {
      insertItem.run(`d_w1_${i}`, 'w1', sampleData);
    }
  }
}

// Helper: generate a random token for a workflow
export function generateToken(workflowId: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `dpk_${rand}_${workflowId.replace(/[^a-z0-9]/gi, '').slice(0, 8)}_live`;
}
