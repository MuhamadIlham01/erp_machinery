import { useState } from "react";
import { KeyRound, Pencil, Plus } from "lucide-react";
import { qs } from "../../api/client";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { SearchInput } from "../../components/ui/SearchInput";
import { Table, TableBody, Td, Th } from "../../components/ui/Table";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch } from "../../hooks/useFetch";
import { formatDate } from "../../lib/format";
import type { AppUser } from "../../types/models";
import { useAuth } from "../auth/AuthContext";
import { ResetPasswordModal } from "./ResetPasswordModal";
import { UserFormModal } from "./UserFormModal";

export function UsersPage() {
  const me = useAuth().user!;
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const { data, loading, error, reload } = useFetch<AppUser[]>(`/users${qs({ search: debounced })}`);
  const [form, setForm] = useState<AppUser | "new" | null>(null);
  const [resetting, setResetting] = useState<AppUser | null>(null);
  const users = data ?? [];

  return (
    <div>
      <PageHeader
        title="Users"
        description="Kelola akun yang bisa masuk ke aplikasi. Akun tidak dihapus, hanya dinonaktifkan."
        action={
          <Button onClick={() => setForm("new")}>
            <Plus size={16} className="mr-1.5" /> Tambah User
          </Button>
        }
      />
      <div className="mb-4 max-w-md">
        <SearchInput value={search} onChange={setSearch} placeholder="Cari nama atau email..." />
      </div>
      {error && <p className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Table>
        <thead>
          <tr>
            <Th>Nama</Th>
            <Th>Email</Th>
            <Th>Peran</Th>
            <Th>Status</Th>
            <Th>Dibuat</Th>
            <Th className="text-right">Aksi</Th>
          </tr>
        </thead>
        <TableBody loading={loading && !data} isEmpty={users.length === 0} cols={6} emptyTitle={debounced ? "Tidak ada user yang cocok" : "Belum ada user"}>
          {users.map((u) => (
            <tr key={u.id} className={`hover:bg-gray-50 ${u.isActive ? "" : "opacity-60"}`}>
              <Td className="font-medium">
                {u.name}
                {u.id === me.id && <span className="ml-2 text-xs font-normal text-gray-500">(Anda)</span>}
              </Td>
              <Td>{u.email}</Td>
              <Td>
                <Badge tone={u.role === "ADMIN" ? "indigo" : "gray"}>{u.role === "ADMIN" ? "Admin" : "User"}</Badge>
              </Td>
              <Td>
                <Badge tone={u.isActive ? "green" : "red"}>{u.isActive ? "Aktif" : "Nonaktif"}</Badge>
              </Td>
              <Td>{formatDate(u.createdAt)}</Td>
              <Td className="text-right">
                <div className="flex justify-end gap-3">
                  <button onClick={() => setForm(u)} aria-label="Edit" className="text-gray-500 hover:text-gray-900">
                    <Pencil size={16} />
                  </button>
                  {u.id !== me.id && (
                    <button onClick={() => setResetting(u)} aria-label="Reset password" className="text-gray-500 hover:text-gray-900">
                      <KeyRound size={16} />
                    </button>
                  )}
                </div>
              </Td>
            </tr>
          ))}
        </TableBody>
      </Table>

      {form && (
        <UserFormModal
          user={form === "new" ? null : form}
          isSelf={form !== "new" && form.id === me.id}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}
      {resetting && <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} />}
    </div>
  );
}