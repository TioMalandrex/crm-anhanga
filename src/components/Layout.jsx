import React, { useState, useEffect } from "react";
import { Outlet, NavLink, Link, useLocation } from "react-router-dom";
import { Zap, LayoutDashboard, Users, CalendarCheck, Building2, Shield, LogOut, Menu, X, KanbanSquare, FileSpreadsheet, Database, Activity, ScrollText, ChevronDown, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCrmAuth } from "@/lib/CrmAuthContext";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/politicos", label: "Políticos", icon: Users },
  { to: "/kanban", label: "Kanban", icon: KanbanSquare },
  { to: "/camaras", label: "Câmaras", icon: Building2 },
  { to: "/atendimentos", label: "Atendimentos", icon: CalendarCheck },
  { to: "/importacao", label: "Importação / Exportação", icon: FileSpreadsheet },
];

const adminItems = [
  { to: "/relatorio-mensal", label: "Relatório Mensal", icon: FileText, roles: ["admin", "gestor"] },
  { to: "/monitoramento", label: "Monitoramento", icon: Activity, roles: ["admin", "gestor"] },
  { to: "/auditoria", label: "Auditoria", icon: ScrollText, roles: ["admin"] },
  { to: "/usuarios", label: "Usuários", icon: Shield, roles: ["admin"] },
  { to: "/atualizar-base", label: "Atualizar Base", icon: Database, roles: ["admin"] },
];

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const { crmUser, crmLogout, crmInvoke } = useCrmAuth();
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  // Auto-expand admin section if on an admin page
  useEffect(() => {
    if (adminItems.some((item) => location.pathname.startsWith(item.to))) {
      setAdminOpen(true);
    }
  }, [location.pathname]);

  // Page view audit tracking (fire-and-forget)
  useEffect(() => {
    if (crmUser && !location.pathname.startsWith("/crm/")) {
      crmInvoke("crmData", { action: "logPageView", page: location.pathname, path: location.pathname }).catch(() => {});
    }
  }, [location.pathname]);

  const visibleAdminItems = adminItems.filter((item) => item.roles.includes(crmUser?.role));
  const isAdminSectionVisible = visibleAdminItems.length > 0;
  const isAdminSectionActive = adminItems.some((item) => location.pathname.startsWith(item.to));

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 py-6 border-b border-border">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Zap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">CRM Anhangá</h1>
          <p className="text-xs text-muted-foreground">Gestão Inteligente</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={closeMenu}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )
            }
          >
            <item.icon className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
            {item.label}
          </NavLink>
        ))}

        {isAdminSectionVisible && (
          <div className="pt-2">
            <button
              onClick={() => setAdminOpen(!adminOpen)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isAdminSectionActive ? "text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Shield className="h-4.5 w-4.5" style={{ width: 18, height: 18 }} />
              Administração
              <ChevronDown className={cn("ml-auto h-4 w-4 transition-transform", adminOpen && "rotate-180")} />
            </button>
            {adminOpen && (
              <div className="mt-1 ml-3 space-y-0.5 border-l border-border pl-3">
                {visibleAdminItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )
                    }
                  >
                    <item.icon className="h-4 w-4" style={{ width: 16, height: 16 }} />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      <div className="px-3 py-4 border-t border-border">
        <div className="flex items-center gap-2 px-3 py-2 mb-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
            {(crmUser?.nome_completo || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{crmUser?.nome_completo}</p>
            <p className="text-xs text-muted-foreground truncate">@{crmUser?.nome_usuario}</p>
          </div>
        </div>
        <button
          onClick={crmLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-sidebar lg:block">
        <SidebarContent />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={closeMenu} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-sidebar shadow-xl">
            <button
              onClick={closeMenu}
              className="absolute right-3 top-5 rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setMenuOpen(true)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="flex items-center gap-2" onClick={closeMenu}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-4 w-4" />
            </div>
            <span className="font-bold text-foreground">CRM Anhangá</span>
          </Link>
        </header>

        <main className="min-h-screen">
          <Outlet />
        </main>
      </div>
    </div>
  );
}