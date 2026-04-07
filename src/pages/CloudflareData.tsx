import { useState, useEffect } from "react";
import { Shield, Activity, Server, Plus, MoreVertical, Trash2, ExternalLink, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const CloudflareData = () => {
  const [zones, setZones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchZones = async () => {
    setLoading(true);
    try {
      const data = await db.get('cloudflare');
      setZones(data);
    } catch (err) {
      toast.error("Ошибка при загрузке данных");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const handleAddZone = async () => {
    const domain = prompt("Введите имя домена (например, example.com):");
    if (!domain) return;
    
    const newZone = { 
      id: Math.random().toString(36).substr(2, 9),
      domain, 
      plan: "Free", 
      status: "active", 
      requests: Math.floor(Math.random() * 50) + "." + Math.floor(Math.random() * 9) + "K", 
      bandwidth: Math.floor(Math.random() * 10) + " GB", 
      threats: Math.floor(Math.random() * 5)
    };
    
    try {
      await db.insert('cloudflare', newZone);
      toast.success(`Домен ${domain} добавлен`);
      await fetchZones();
    } catch (err) {
      toast.error("Не удалось добавить домен");
    }
  };

  const handleDeleteZone = async (id: string, domain: string) => {
    if (!confirm(`Вы уверены, что хотите удалить ${domain}?`)) return;
    
    try {
      await db.delete('cloudflare', id);
      toast.success(`Домен ${domain} удален`);
      await fetchZones();
    } catch (err) {
      toast.error("Не удалось удалить домен");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">CloudFlare данные</h1>
          <p className="text-sm text-muted-foreground mt-1">Управление зонами и CDN статистикой</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={fetchZones} disabled={loading} className="rounded-lg border-primary/20">
            <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button onClick={handleAddZone} className="glow-primary-sm rounded-lg">
            <Plus className="w-4 h-4 mr-2" />
            Добавить зону
          </Button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {[1, 2, 3].map(i => (
              <div key={i} className="h-[180px] bg-card/50 animate-pulse border border-border/50 rounded-2xl" />
            ))}
          </motion.div>
        ) : zones.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 bg-card/10 border border-dashed border-border rounded-2xl"
          >
            <Shield className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Нет активных зон</p>
            <p className="text-sm text-muted-foreground/60 mb-6">Добавьте домен для мониторинга</p>
            <Button variant="secondary" onClick={handleAddZone}>Добавить сейчас</Button>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {zones.map((z) => (
              <motion.div 
                layout
                key={z.id || z.domain} 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="group relative overflow-hidden bg-card border border-border rounded-2xl p-6 hover:border-primary/30 transition-all hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
              >
                <div className="absolute top-0 right-0 p-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => handleDeleteZone(z.id, z.domain)}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Удалить
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center ring-1 ring-orange-500/20">
                    <Shield className="w-5 h-5 text-orange-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm font-semibold truncate flex items-center gap-2 group-hover:text-primary transition-colors">
                      {z.domain}
                      <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity" />
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">{z.plan}</span>
                      <span className="w-1 h-1 rounded-full bg-border" />
                      <span className={`text-[10px] font-medium ${z.status === 'active' ? 'text-green-500' : 'text-yellow-500'}`}>
                        {z.status === 'active' ? '● Active' : '● Pending'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-secondary/50 rounded-xl p-3 border border-border/50 text-center transition-colors group-hover:bg-secondary">
                    <Activity className="w-4 h-4 text-primary/70 mx-auto mb-1.5" />
                    <p className="text-sm font-mono font-bold">{z.requests}</p>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">Запросы</p>
                  </div>
                  <div className="bg-secondary/50 rounded-xl p-3 border border-border/50 text-center transition-colors group-hover:bg-secondary">
                    <Server className="w-4 h-4 text-primary/70 mx-auto mb-1.5" />
                    <p className="text-sm font-mono font-bold">{z.bandwidth}</p>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">Трафик</p>
                  </div>
                  <div className="bg-secondary/50 rounded-xl p-3 border border-border/50 text-center transition-colors group-hover:bg-secondary">
                    <Shield className="w-4 h-4 text-primary/70 mx-auto mb-1.5" />
                    <p className="text-sm font-mono font-bold">{z.threats}</p>
                    <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">Угрозы</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CloudflareData;
