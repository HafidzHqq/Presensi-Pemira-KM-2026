import assert from "node:assert";

// Self-check: Report list tab filtering & search matching
function filterReportList(attendances, absentStudents, activeTab, search) {
  let displayList = [];
  if (activeTab === "present") {
    displayList = attendances.map((a) => ({
      nim: a.nim,
      name: a.name,
      isPresent: true,
      scanned_at: a.scanned_at,
    }));
  } else if (activeTab === "absent") {
    displayList = absentStudents.map((s) => ({
      nim: s.nim,
      name: s.name,
      isPresent: false,
    }));
  } else {
    const presentMap = new Map();
    attendances.forEach((a) => presentMap.set(a.nim, a.scanned_at));
    const all = [...attendances, ...absentStudents];
    displayList = all.map((s) => ({
      nim: s.nim,
      name: s.name,
      isPresent: presentMap.has(s.nim),
      scanned_at: presentMap.get(s.nim),
    }));
  }

  const query = search.trim().toLowerCase();
  if (!query) return displayList;

  return displayList.filter(
    (item) =>
      item.nim.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query)
  );
}

const mockAttendances = [
  { nim: "122140001", name: "Alice Budi", scanned_at: "10:15:00" },
  { nim: "123140002", name: "Charlie Pratama", scanned_at: "10:18:22" },
];

const mockAbsent = [
  { nim: "124140003", name: "Danu Setiawan" },
];

// 1. Tab "present" filter
const presentOnly = filterReportList(mockAttendances, mockAbsent, "present", "");
assert.strictEqual(presentOnly.length, 2);
assert.strictEqual(presentOnly[0].isPresent, true);

// 2. Tab "absent" filter
const absentOnly = filterReportList(mockAttendances, mockAbsent, "absent", "");
assert.strictEqual(absentOnly.length, 1);
assert.strictEqual(absentOnly[0].nim, "124140003");
assert.strictEqual(absentOnly[0].isPresent, false);

// 3. Search by partial NIM
const searchNim = filterReportList(mockAttendances, mockAbsent, "present", "12314");
assert.strictEqual(searchNim.length, 1);
assert.strictEqual(searchNim[0].name, "Charlie Pratama");

// 4. Search by case-insensitive name
const searchName = filterReportList(mockAttendances, mockAbsent, "all", "danu");
assert.strictEqual(searchName.length, 1);
assert.strictEqual(searchName[0].nim, "124140003");

console.log("Report filter logic self-checks passed!");
