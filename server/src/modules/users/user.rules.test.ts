import { describe, expect, it } from "vitest";
import { userChangeProblem } from "./user.rules";

const admin = { role: "ADMIN", isActive: true } as const;
const user = { role: "USER", isActive: true } as const;

describe("userChangeProblem", () => {
  it("menolak admin mengubah peran/status dirinya sendiri", () => {
    expect(userChangeProblem({ target: admin, next: user, isSelf: true, otherActiveAdmins: 2 })).not.toBeNull();
    expect(userChangeProblem({ target: admin, next: { ...admin, isActive: false }, isSelf: true, otherActiveAdmins: 2 })).not.toBeNull();
  });
  it("mengizinkan edit diri sendiri yang tidak mengubah peran/status", () => {
    expect(userChangeProblem({ target: admin, next: admin, isSelf: true, otherActiveAdmins: 0 })).toBeNull();
  });
  it("menolak menurunkan atau menonaktifkan admin aktif terakhir", () => {
    expect(userChangeProblem({ target: admin, next: user, isSelf: false, otherActiveAdmins: 0 })).not.toBeNull();
    expect(userChangeProblem({ target: admin, next: { ...admin, isActive: false }, isSelf: false, otherActiveAdmins: 0 })).not.toBeNull();
  });
  it("mengizinkan jika masih ada admin aktif lain", () => {
    expect(userChangeProblem({ target: admin, next: user, isSelf: false, otherActiveAdmins: 1 })).toBeNull();
  });
  it("mengizinkan menaikkan USER menjadi ADMIN dan menonaktifkan USER", () => {
    expect(userChangeProblem({ target: user, next: admin, isSelf: false, otherActiveAdmins: 0 })).toBeNull();
    expect(userChangeProblem({ target: user, next: { ...user, isActive: false }, isSelf: false, otherActiveAdmins: 0 })).toBeNull();
  });
});