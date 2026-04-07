import { useState, useEffect } from "react";
import { Users, Plus, Trash2, Loader2, ShieldCheck, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface UserItem {
  id: string;
  email: string;
  name?: string;
  role?: string;
  createdAt?: string;
}

const UsersPage = () => {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("user");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    const data = await db.get("users");
    setUsers(data.map((u: any) => ({ id: u.id, email: u.email, name: u.name, role: u.role || "user", createdAt: u.createdAt })));
    setIsLoading(false);
  };

  const handleCreate = async () => {
    if (!email || !password) return;
    setIsSaving(true);
    await db.insert("users", {
      id: Math.random().toString(36).substr(2, 9),
      email,
      password,
      name: name || email.split("@")[0],
      role,
      createdAt: new Date().toISOString(),
    });
    setEmail("");
    setPassword("");
    setName("");
    setRole("user");
    setOpen(false);
    setIsSaving(false);
    loadUsers();
  };

  const handleDelete = async (id: string) => {
    await db.delete("users", id);
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Пользователи</h1>
          <p className="text-sm text-muted-foreground mt-1">Управление аккаунтами платформы</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Добавить
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новый пользователь</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Имя</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя пользователя" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Email *</label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Пароль *</label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">Роль</label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="bg-secondary border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">
                      <span className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                        Администратор
                      </span>
                    </SelectItem>
                    <SelectItem value="user">
                      <span className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5" />
                        Пользователь
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleCreate} disabled={!email || !password || isSaving} className="w-full">
                {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Создать пользователя
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>Нет пользователей</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground uppercase tracking-wider">
                <th className="px-5 py-3">Имя</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Роль</th>
                <th className="px-5 py-3">Создан</th>
                <th className="px-5 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3.5 text-sm font-medium">{u.name || "—"}</td>
                  <td className="px-5 py-3.5 text-sm text-muted-foreground">{u.email}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
                      u.role === "admin" 
                        ? "bg-primary/10 text-primary" 
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {u.role === "admin" ? (
                        <><ShieldCheck className="w-3 h-3" /> Админ</>
                      ) : (
                        <><User className="w-3 h-3" /> Пользователь</>
                      )}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-muted-foreground">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString("ru-RU") : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
