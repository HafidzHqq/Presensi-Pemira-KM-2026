export interface Student {
  id: string;
  nim: string;
  name: string;
  created_at: string;
  email?: string | null;
  prodi?: string | null;
  fakultas?: string | null;
  jenjang?: string | null;
  status_pemeriksaan?: string | null;
  angkatan?: string;
}

export interface Session {
  id: string;
  title: string;
  date: string;
  note: string | null;
  status: "active" | "closed";
  created_at: string;
  total_attendance?: number;
  /** Sesi tetap bawaan sistem: tidak bisa dihapus. */
  locked?: boolean;
  sort_order?: number;
}

export interface Attendance {
  id: string;
  session_id: string;
  nim: string;
  name: string;
  scanned_at: string;
  prodi?: string | null;
  angkatan?: string | null;
  fakultas?: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

export type AttendanceScanStatus =
  | "success"
  | "already_attended"
  | "not_found"
  | "not_eligible"
  | "session_closed"
  | "error";

export interface AttendanceResult {
  status: AttendanceScanStatus;
  message: string;
  student?: {
    nim: string;
    name: string;
  };
  attendance?: Attendance;
  error?: string;
}

export interface MonitorStats {
  totalHadir: number;
  totalDpt: number;
  persentase: number;
  belumHadir: number;
}

export interface AngkatanStat {
  year: string;
  label: string;
  hadir: number;
  total: number;
  persentase: number;
}

export interface RecentAttendee {
  id: string;
  nim: string;
  name: string;
  prodi: string;
  angkatan: string;
  scanned_at: string;
  timeFormatted: string;
}

export interface DashboardMetrics {
  totalDpt: number;
  votedCount: number;
  verifiedCount: number;
  unverifiedCount: number;
  verifiedNotVoted: number;
  participationRate: number;
}

export interface HourlyParticipation {
  hour: string;
  count: number;
  cumulative: number;
}

export interface VerificationRow {
  id: string;
  nim: string;
  name: string;
  prodi: string;
  time: string;
  status: string;
  isAttended: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
