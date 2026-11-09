// Migrasi data dari SQLite (data/presensi.sqlite) ke Cloud Firestore.
// Dijalankan manual sekali saja: node scripts/migrate-sqlite-to-firestore.mjs
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { existsSync } from "node:fs";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyD-67aAz6BZZILpSkNRX50geDqv4prTD0s",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "pemira-km-itera.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "pemira-km-itera",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "pemira-km-itera.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "264362244516",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:264362244516:web:918aef7dbeda3e088de931",
};

const sqlitePath = process.argv[2] ?? path.join(process.cwd(), "data", "presensi.sqlite");

if (!existsSync(sqlitePath)) {
  console.error(`File SQLite tidak ditemukan: ${sqlitePath}`);
  process.exit(1);
}

const db = getFirestore(initializeApp(firebaseConfig));
const sqlite = new DatabaseSync(sqlitePath);

/** ID dokumen attendance deterministik agar (session_id, nim) tetap unik. */
const attendanceDocId = (sessionId, nim) => `${sessionId}_${nim.trim()}`;

async function migrateTable(table, mapRow) {
  const rows = sqlite.prepare(`SELECT * FROM ${table}`).all();
  let count = 0;

  for (const rawRow of rows) {
    const row = { ...rawRow };
    const { id, data } = mapRow(row);
    await setDoc(doc(db, table, id), data);
    count++;
  }

  console.log(`${table}: ${count} dokumen ditulis`);
}

async function main() {
  await migrateTable("admins", (row) => ({
    id: row.id,
    data: {
      id: row.id,
      email: row.email,
      password_hash: row.password_hash,
      name: row.name,
      created_at: row.created_at,
    },
  }));

  await migrateTable("students", (row) => ({
    id: row.id,
    data: {
      id: row.id,
      nim: row.nim,
      name: row.name,
      created_at: row.created_at,
    },
  }));

  await migrateTable("sessions", (row) => ({
    id: row.id,
    data: {
      id: row.id,
      title: row.title,
      date: row.date,
      note: row.note ?? null,
      status: row.status ?? "active",
      created_at: row.created_at,
    },
  }));

  await migrateTable("attendance", (row) => ({
    id: attendanceDocId(row.session_id, row.nim),
    data: {
      id: attendanceDocId(row.session_id, row.nim),
      session_id: row.session_id,
      nim: row.nim,
      name: row.name,
      scanned_at: row.scanned_at,
    },
  }));

  console.log("Migrasi selesai.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
