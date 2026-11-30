export type UserState = { role: "ADMIN" | "USER"; isActive: boolean };

// Mengembalikan pesan penolakan, atau null jika perubahan diperbolehkan.
export function userChangeProblem(a: { target: UserState; next: UserState; isSelf: boolean; otherActiveAdmins: number }): string | null {
  const changed = a.target.role !== a.next.role || a.target.isActive !== a.next.isActive;
  if (a.isSelf && changed) return "Anda tidak bisa mengubah peran atau status akun Anda sendiri.";
  const wasActiveAdmin = a.target.role === "ADMIN" && a.target.isActive;
  const stillActiveAdmin = a.next.role === "ADMIN" && a.next.isActive;
  if (wasActiveAdmin && !stillActiveAdmin && a.otherActiveAdmins === 0) return "Minimal harus ada satu Admin aktif.";
  return null;
}