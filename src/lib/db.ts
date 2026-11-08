import { Pool, PoolConfig } from "pg";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
}

export interface Session {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  created_at: string;
  total_attendance?: number;
}

export interface Attendance {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
}

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
}

declare global {
  // eslint-disable-next-line no-var
  var pgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var pgInitPromise: Promise<void> | undefined;
}

export function getPool(): Pool {
  if (globalThis.pgPool) {
    return globalThis.pgPool;
  }

  const poolConfig: PoolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
      }
    : {
        host: process.env.POSTGRES_HOST || process.env.PGHOST || "localhost",
        port: Number(process.env.POSTGRES_PORT || process.env.PGPORT || 5432),
        user: process.env.POSTGRES_USER || process.env.PGUSER || "postgres",
        password: process.env.POSTGRES_PASSWORD || process.env.PGPASSWORD || "postgres",
        database: process.env.POSTGRES_DB || process.env.PGDATABASE || "presensi_db",
      };

  const pool = new Pool({
    ...poolConfig,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  globalThis.pgPool = pool;
  return pool;
}

// Backwards-compatible alias
export const getDb = getPool;

export async function ensureDbInitialized(): Promise<void> {
  if (globalThis.pgInitPromise) {
    return globalThis.pgInitPromise;
  }

  globalThis.pgInitPromise = (async () => {
    const pool = getPool();
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS admins (
          id VARCHAR(64) PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          name VARCHAR(255) NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS students (
          id VARCHAR(64) PRIMARY KEY,
          nim VARCHAR(64) UNIQUE NOT NULL,
          name VARCHAR(255) NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sessions (
          id VARCHAR(64) PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          date VARCHAR(32) NOT NULL,
          note TEXT,
          status VARCHAR(32) DEFAULT 'active',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS attendance (
          id VARCHAR(64) PRIMARY KEY,
          session_id VARCHAR(64) NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
          nim VARCHAR(64) NOT NULL,
          name VARCHAR(255) NOT NULL,
          scanned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(session_id, nim)
        );

        CREATE INDEX IF NOT EXISTS idx_students_nim ON students(nim);
        CREATE INDEX IF NOT EXISTS idx_attendance_session ON attendance(session_id);
        CREATE INDEX IF NOT EXISTS idx_attendance_nim ON attendance(nim);
      `);

      // Seed Admin
      const adminCheck = await client.query("SELECT COUNT(*)::int as count FROM admins");
      if (adminCheck.rows[0].count === 0) {
        const defaultPasswordHash = bcrypt.hashSync("admin123", 10);
        await client.query(
          `INSERT INTO admins (id, email, password_hash, name)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (email) DO NOTHING`,
          [crypto.randomUUID(), "admin@presensi.ac.id", defaultPasswordHash, "Administrator Utama"]
        );
      }

      // Seed Students if empty
      const studentCheck = await client.query("SELECT COUNT(*)::int as count FROM students");
      if (studentCheck.rows[0].count === 0) {
        const initialStudents = [
          { nim: "220101001", name: "Ahmad Rizky Pratama" },
          { nim: "220101002", name: "Bunga Citra Lestari" },
          { nim: "220101003", name: "Candra Wijaya" },
          { nim: "220101004", name: "Dewi Sartika Putri" },
          { nim: "220101005", name: "Eko Prasetyo Nugroho" },
          { nim: "220101006", name: "Fajar Maulana" },
          { nim: "220101007", name: "Gita Gutawa Nurhaliza" },
          { nim: "220101008", name: "Hafidz Nur Syamsi" },
          { nim: "220101009", name: "Indah Permatasari" },
          { nim: "220101010", name: "Joko Supriyanto" },
          { nim: "220101011", name: "Kirana Anindya" },
          { nim: "220101012", name: "Lukman Hakim" },
          { nim: "220101013", name: "Maya Safitri" },
          { nim: "220101014", name: "Nanda Kurniawan" },
          { nim: "220101015", name: "Olivia Rahmadhani" },
        ];

        for (const s of initialStudents) {
          await client.query(
            `INSERT INTO students (id, nim, name) VALUES ($1, $2, $3) ON CONFLICT (nim) DO NOTHING`,
            [crypto.randomUUID(), s.nim, s.name]
          );
        }
      }

      // Seed Session if empty
      const sessionCheck = await client.query("SELECT COUNT(*)::int as count FROM sessions");
      if (sessionCheck.rows[0].count === 0) {
        const today = new Date().toISOString().split("T")[0];
        const sessionId = crypto.randomUUID();
        await client.query(
          `INSERT INTO sessions (id, title, date, note, status) VALUES ($1, $2, $3, $4, 'active')`,
          [sessionId, "Debat Publik Calon Ketua BEM KM ITERA", today, "Sesi presensi utama di Aula Gedung Kuliah Umum (GKU)"]
        );

        await client.query(
          `INSERT INTO attendance (id, session_id, nim, name) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
          [crypto.randomUUID(), sessionId, "220101001", "Ahmad Rizky Pratama"]
        );
        await client.query(
          `INSERT INTO attendance (id, session_id, nim, name) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
          [crypto.randomUUID(), sessionId, "220101002", "Bunga Citra Lestari"]
        );
      }
    } finally {
      client.release();
    }
  })();

  return globalThis.pgInitPromise;
}

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  await ensureDbInitialized();
  const pool = getPool();
  const res = await pool.query(text, params);
  return res.rows as T[];
}

