import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Globe, ExternalLink, MoreVertical, Plus, Search, Loader2, Trash2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Site {
  id?: string;
  name: string;
  url: string;
  adminUrl: string;
  adminLogin: string;
  adminPassword: string;
  status: string;
  createdAt?: string;
}

const normalizeUrl = (url: string) => {
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) return "https://" + url;
  return url;
};

const Sites = () => {
  const [sites, setSites] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showPassword, setShowPassword] = useState<Record<string, boolean>>({});

  const [form, setForm] = useState({
    url: "",
    adminUrl: "",
    adminLogin: "",
    adminPassword: "",
  });

  useEffect(() => {
    loadSites();
  }, []);

  const loadSites = async () => {
    const data = await db.get("sites");
    setSites(data);
  };

  const handleAdd = async () => {
    if (!form.url) return;
    setIsSaving(true);

    const domain = form.url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    await db.insert("sites", {
      name: domain,
      url: form.url,
      adminUrl: form.adminUrl,
      adminLogin: form.adminLogin,
      adminPassword: form.adminPassword,
      status: "active",
      createdAt: new Date().toISOString(),
    });

    setForm({ url: "", adminUrl: "", adminLogin: "", adminPassword: "" });
    setOpen(false);
    setIsSaving(false);
    loadSites();
  };

  const handleDelete = async (id: string) => {
    await db.delete("sites", id);
    loadSites();
  };

  const filtered = sites.filter((s) =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.url?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Сайты</h1>
          <p className="text-sm text-muted-foreground mt-1">{sites.length} сайтов в системе</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 glow-primary-sm">
              <Plus className="w-4 h-4" />
              Добавить сайт
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Globe className="w-4 h-4 text-primary" />
                </div>
                Новый сайт
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              {/* URL сайта */}
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">URL сайта *</label>
                <Input
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://example.com"
                  className="bg-secondary border-border"
                />
              </div>

              {/* Разделитель */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <LogIn className="w-3 h-3" />
                  Вход в админку
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* Админка */}
              <div>
                <label className="text-sm text-muted-foreground mb-1.5 block">URL админ-панели</label>
                <Input
                  value={form.adminUrl}
                  onChange={(e) => setForm({ ...form, adminUrl: e.target.value })}
                  placeholder="https://example.com/wp-admin"
                  className="bg-secondary border-border"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1.5 block">Логин</label>
                  <Input
                    value={form.adminLogin}
                    onChange={(e) => setForm({ ...form, adminLogin: e.target.value })}
                    placeholder="admin"
                    className="bg-secondary border-border"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1.5 block">Пароль</label>
                  <Input
                    type="password"
                    value={form.adminPassword}
                    onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                    placeholder="••••••••"
                    className="bg-secondary border-border"
                  />
                </div>
              </div>

              <Button onClick={handleAdd} disabled={!form.url || isSaving} className="w-full h-10 glow-primary-sm">
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Plus className="w-4 h-4 mr-2" />
                )}
                Добавить сайт
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Поиск */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Поиск по доменам..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-secondary border-border"
        />
      </div>

      {/* Карточки сайтов */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        {filtered.map((site) => (
          <div key={site.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/20 transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Globe className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-mono text-sm font-medium">{site.name}</p>
                  <p className="text-xs text-muted-foreground truncate max-w-[180px]">{site.url}</p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(site.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              {site.adminUrl && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Админка</span>
                  <a href={normalizeUrl(site.adminUrl)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate max-w-[160px] text-xs font-mono">
                    {site.adminUrl.replace(/^https?:\/\//, "")}
                  </a>
                </div>
              )}
              {site.adminLogin && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Логин</span>
                  <span className="font-mono text-xs">{site.adminLogin}</span>
                </div>
              )}
              {site.adminPassword && (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Пароль</span>
                  <button
                    onClick={() => setShowPassword(prev => ({ ...prev, [site.id]: !prev[site.id] }))}
                    className="font-mono text-xs hover:text-primary transition-colors"
                  >
                    {showPassword[site.id] ? site.adminPassword : "••••••••"}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
              <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
                site.status === "active" ? "bg-primary/10 text-primary" : "bg-accent text-muted-foreground"
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${site.status === "active" ? "bg-primary" : "bg-muted-foreground"}`} />
                {site.status === "active" ? "Активен" : "Обслуживание"}
              </span>
              {site.url && (
                <a href={normalizeUrl(site.url)} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        ))}
      </motion.div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Globe className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>{search ? "Ничего не найдено" : "Нет добавленных сайтов"}</p>
        </div>
      )}
    </div>
  );
};

export default Sites;
