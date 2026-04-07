import { useState, useEffect } from "react";
import { FolderOpen, Plus, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";

const Projects = () => {
  const [projects, setProjects] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const data = await db.get('projects');
      setProjects(data);
    };
    fetchData();
  }, []);

  const handleAddProject = async () => {
    const name = prompt("Название проекта:");
    if (!name) return;
    const newProject = { name, sites: 0, updated: "Только что" };
    await db.insert('projects', newProject);
    const data = await db.get('projects');
    setProjects(data);
  };


  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Проекты</h1>
        <Button onClick={handleAddProject} className="glow-primary-sm">
          <Plus className="w-4 h-4 mr-2" />
          Создать проект
        </Button>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div key={p.name} className="bg-card border border-border rounded-xl p-5 hover:border-primary/20 transition-colors cursor-pointer">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <FolderOpen className="w-4 h-4 text-primary" />
              </div>
              <p className="font-medium">{p.name}</p>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{p.sites} сайтов</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {p.updated}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Projects;
