// Skrip diagnostik koneksi Cloud Firestore (dijalankan manual, bukan bagian aplikasi).
// Usage: node scripts/check-firestore.mjs
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "AIzaSyD-67aAz6BZZILpSkNRX50geDqv4prTD0s",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "pemira-km-itera.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "pemira-km-itera",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "pemira-km-itera.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "264362244516",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "1:264362244516:web:918aef7dbeda3e088de931",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const report = (label, ok, detail = "") =>
  console.log(`${ok ? "OK  " : "FAIL"}  ${label}${detail ? ` -> ${detail}` : ""}`);

async function main() {
  let failures = 0;

  try {
    const snapshot = await getDocs(collection(db, "students"));
    report("read students", true, `${snapshot.size} dokumen`);
  } catch (error) {
    failures++;
    report("read students", false, `${error.code}: ${error.message}`);
  }

  const probeRef = doc(db, "_healthcheck", "probe");
  try {
    await setDoc(probeRef, { at: new Date().toISOString() });
    report("write probe", true);
    await deleteDoc(probeRef);
    report("delete probe", true);
  } catch (error) {
    failures++;
    report("write probe", false, `${error.code}: ${error.message}`);
  }

  process.exit(failures > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
