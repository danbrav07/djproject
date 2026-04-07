import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Globe, Key, Shield, TrendingUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const Dashboard = () => {
  const [stats, setStats] = useState<any[]>([]);
  const [recentSites, setRecentSites] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const sites = await db.get('sites');
      const passwords = await db.get('passwords');
      const cf = await db.get('cloudflare');

      setStats([
        { label: "Всего сайтов", value: sites.length.toString(), icon: Globe, change: "+0 за месяц" },
        { label: "Пароли", value: passwords.length.toString(), icon: Key, change: "Все защищены" },
        { label: "CF зоны", value: cf.length.toString(), icon: Shield, change: "Активны" },
        { label: "Uptime", value: "99.9%", icon: TrendingUp, change: "За 30 дней" },
      ]);

      setRecentSites(sites.slice(0, 4));
    };
    fetchData();
  }, []);


  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Дашборд</h1>
          <p className="text-sm text-muted-foreground mt-1">Обзор вашей сети сайтов</p>
        </div>
        <Button className="glow-primary-sm">
          <Plus className="w-4 h-4 mr-2" />
          Добавить сайт
        </Button>
      </div>

      {/* Stats */}
      <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <motion.div key={s.label} variants={item} className="bg-card border border-border rounded-xl p-5 hover:border-primary/20 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">{s.label}</span>
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <s.icon className="w-4 h-4 text-primary" />
              </div>
            </div>
            <p className="text-2xl font-semibold font-mono">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.change}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Recent sites */}
      <div>
        <h2 className="text-lg font-medium mb-4">Недавние сайты</h2>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="grid grid-cols-4 gap-4 px-5 py-3 text-xs text-muted-foreground uppercase tracking-wider border-b border-border">
            <span>Домен</span>
            <span>Статус</span>
            <span>SSL</span>
            <span>CloudFlare</span>
          </div>
          {recentSites.map((site) => (
            <div key={site.name} className="grid grid-cols-4 gap-4 px-5 py-4 hover:bg-surface-hover transition-colors border-b border-border last:border-0 cursor-pointer">
              <span className="font-mono text-sm">{site.name}</span>
              <span>
                <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
                  site.status === "active" ? "bg-primary/10 text-primary" : "bg-accent text-muted-foreground"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${site.status === "active" ? "bg-primary" : "bg-muted-foreground"}`} />
                  {site.status === "active" ? "Активен" : "Обслуживание"}
                </span>
              </span>
              <span className="text-sm">{site.ssl ? "✓" : "—"}</span>
              <span className="text-sm">{site.cf ? "✓" : "—"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
