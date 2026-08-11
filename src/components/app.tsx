/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { registerCustomElement } from "ojs/ojvcomponent";
import { ComponentChildren, h } from "preact";
import { useEffect, useState } from "preact/hooks";
import Context = require("ojs/ojcontext");
import { Content } from "./content/index";

type Props = Readonly<{
  appName?: string;
  userLogin?: string;
}>;

export const App = registerCustomElement(
  "app-root",
  ({ appName = "NorthStar Billing" }: Props) => {
    const [activePage, setActivePage] = useState("dashboard");
    const [darkMode, setDarkMode] = useState(() => localStorage.getItem("northstar-theme") === "dark");
    const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia("(min-width: 701px)").matches);
    useEffect(() => {
      Context.getPageContext().getBusyContext().applicationBootstrapComplete();
    }, []);
    useEffect(() => {
      document.documentElement.dataset.theme = darkMode ? "dark" : "light";
      localStorage.setItem("northstar-theme", darkMode ? "dark" : "light");
    }, [darkMode]);
    const navigateTo = (page: string) => {
      setActivePage(page);
      if (window.matchMedia("(max-width: 700px)").matches) setSidebarOpen(false);
    };
    
    return (
      <div id="appContainer" class={`northstar-shell ${sidebarOpen ? "" : "sidebar-collapsed"}`}>
        <aside class="sidebar"><div class="brand"><div class="brand-mark">N</div><div><strong>NorthStar</strong><span>Billing operations</span></div></div>
          <nav aria-label="Main navigation">
            <p class="nav-label">Workspace</p>
            <NavItem page="dashboard" active={activePage} onNavigate={navigateTo} icon="▦">Dashboard</NavItem>
            <p class="nav-label">Configuration</p>
            <NavItem page="products" active={activePage} onNavigate={navigateTo} icon="◇">Products</NavItem>
            <NavItem page="customers" active={activePage} onNavigate={navigateTo} icon="◉">Customers &amp; Enrollments</NavItem>
            <NavItem page="rules" active={activePage} onNavigate={navigateTo} icon="≡">Billing Rules</NavItem>
            <p class="nav-label">Operations</p>
            <NavItem page="transactions" active={activePage} onNavigate={navigateTo} icon="↗">Transactions</NavItem>
            <NavItem page="bills" active={activePage} onNavigate={navigateTo} icon="▤">Bills &amp; Invoices</NavItem>
          </nav>
          <div class="sidebar-footer"><span class="connection-dot"></span> Local API connected</div>
        </aside>
        {sidebarOpen && <button class="mobile-scrim" type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
        <button class="sidebar-toggle" type="button" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"} aria-expanded={sidebarOpen}><span aria-hidden="true">☰</span></button>
        <main class="main-area"><header class="topbar"><div><span class="environment">LOCAL DEMO</span><span class="topbar-copy">Billing operations workspace</span></div><div class="topbar-actions"><button class="theme-toggle" onClick={() => setDarkMode(!darkMode)} aria-label="Toggle dark mode">{darkMode ? "☀ Light" : "◐ Dark"}</button><div class="user-avatar">OP</div></div></header>
          <Content activePage={activePage} onNavigate={navigateTo} />
        </main>
      </div>
    );
  }
);

function NavItem({ page, active, onNavigate, icon, children }: { page: string; active: string; onNavigate: (page: string) => void; icon: string; children: ComponentChildren }) {
  return <button class={`nav-item ${active === page ? "active" : ""}`} onClick={() => onNavigate(page)} aria-label={typeof children === "string" ? children : undefined} title={typeof children === "string" ? children : undefined}><span>{icon}</span>{children}</button>;
}
