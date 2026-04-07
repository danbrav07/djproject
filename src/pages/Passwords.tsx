import { Key, Copy, Eye, EyeOff, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { db } from "@/lib/db";

const Passwords = () => {
  const [passwords, setPasswords] = useState<any[]>([]);
  const [visibleIdx, setVisibleIdx] = useState<number | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const data = await db.get('passwords');
      setPasswords(data);
    };
    fetchData();
  }, []);

  const handleAddPassword = async () => {
    const service = prompt("Название сервиса:");
    if (!service) return;
    const login = prompt("Логин:");
    const domain = prompt("Домен:");
    
    const newEntry = { service, login, domain };
    await db.insert('passwords', newEntry);
    const data = await db.get('passwords');
    setPasswords(data);
  };



  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Пароли</h1>
        <Button onClick={handleAddPassword} className="glow-primary-sm">
          <Plus className="w-4 h-4 mr-2" />
          Добавить
        </Button>

      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Поиск..." className="pl-10 bg-secondary border-border" />
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {passwords.map((pw, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4 hover:bg-surface-hover transition-colors border-b border-border last:border-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Key className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{pw.service}</p>
              <p className="text-xs text-muted-foreground truncate">{pw.domain}</p>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-mono">{pw.login}</p>
              <p className="text-xs font-mono text-muted-foreground">
                {visibleIdx === i ? "s3cur3P@ss!" : "••••••••••"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setVisibleIdx(visibleIdx === i ? null : i)}
                className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              >
                {visibleIdx === i ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button className="p-2 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Passwords;
