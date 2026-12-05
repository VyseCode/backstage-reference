"use client";

import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

type Entity = {
  name: string;
  title: string;
  kind: "Component" | "API" | "System" | "Resource";
  description: string;
  owner: string;
  lifecycle: "production" | "experimental" | "deprecated";
  tags: string[];
  system: string;
  dependsOn: string[];
  repoUrl: string;
  createdFrom?: string;
  createdAt?: string;
  updatedAt?: string;
};
type Owner = { slug: string; name: string; kind: "team" | "person"; avatar?: string; description?: string; members?: string[] };
type Doc = { entity: string; slug: string; title: string; summary: string; content: string; order: number; updatedAt?: string };
type Definition = { entity: string; protocol: string; definition: string; version: string; visibility: string };
type Check = { id: string; title: string; description: string; status: "passing" | "warning" | "failing"; category: string };
type Scorecard = { entity: string; checks: Check[]; lastReviewed?: string };
type Template = { name: string; title: string; description: string; icon: string; tags: string[]; preset: string };
type Activity = { actor: string; action: string; entity: string; detail: string; category: string; createdAt?: string };
type Snapshot = { entities: Entity[]; owners: Owner[]; docs: Doc[]; definitions: Definition[]; scorecards: Scorecard[]; templates: Template[]; activity: Activity[] };
type Section = "Catalog" | "Dependency graph" | "APIs" | "TechDocs" | "Scorecards" | "Templates" | "Activity";

const iconPaths: Record<string, string> = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  search: "m20 20-4.3-4.3 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  cube: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z M4.3 7.7 12 12l7.7-4.3 M12 12v9 M8 5.3l8 4.5",
  api: "M4 7h16 M4 17h16 M7 4v6 M17 14v6 M9 12h6",
  docs: "M6 3h8l4 4v14H6z M14 3v5h5 M9 12h6 M9 16h6",
  graph: "M6 6h.01 M18 6h.01 M12 18h.01 M6 6l6 12 6-12 M6 6h12",
  shield: "M12 3 20 6v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6l8-3Z M9 12l2 2 4-4",
  template: "M4 4h7v7H4z M14 4h6v4h-6z M14 11h6v9h-6z M4 14h7v6H4z",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  plus: "M12 5v14 M5 12h14",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  back: "M19 12H5 M11 18l-6-6 6-6",
  chevron: "m9 18 6-6-6-6",
  close: "M18 6 6 18 M6 6l12 12",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  dots: "M5 12h.01 M12 12h.01 M19 12h.01",
  pencil: "m15 5 4 4 M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z",
  external: "M14 4h6v6 M20 4l-9 9 M18 13v6H5V6h6",
  filter: "M4 6h16 M7 12h10 M10 18h4",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  layout: "M3 3h18v18H3z M9 3v18 M9 9h12",
  check: "m5 12 4 4L19 6",
  clock: "M12 7v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  server: "M4 5h16v6H4z M4 13h16v6H4z M7 8h.01 M7 16h.01 M11 8h6 M11 16h6",
  package: "m12 3 9 5-9 5-9-5 9-5Z M3 8v9l9 5 9-5V8 M12 13v9",
  web: "M3 5h18v14H3z M3 9h18 M7 7h.01 M10 7h.01",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  command: "M9 7V5a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v14a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2V7Z",
  database: "M12 3c5 0 8 1.3 8 3s-3 3-8 3-8-1.3-8-3 3-3 8-3Z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
};

function Icon({ name, size = 16, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name] ?? iconPaths.cube} />
    </svg>
  );
}

function Glyph({ entity, size }: { entity: Entity; size?: number }) {
  const icon = entity.kind === "API" ? "api" : entity.kind === "System" ? "grid" : "cube";
  return <span className={`entity-glyph ${entity.kind.toLowerCase()}`}><Icon name={icon} size={size ?? 15} /></span>;
}

function initials(name: string) {
  return name.split(/[\s&-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function OwnerChip({ slug, owners }: { slug: string; owners: Owner[] }) {
  const owner = owners.find((item) => item.slug === slug);
  return (
    <span className="owner-chip">
      <span className="owner-avatar">{owner?.avatar || initials(owner?.name ?? slug)}</span>
      {owner?.name ?? slug}
    </span>
  );
}

function Lifecycle({ value }: { value: Entity["lifecycle"] }) {
  return <span className={`lifecycle ${value}`}><span className="lifecycle-dot" />{value}</span>;
}

function Tag({ children, index = 0 }: { children: ReactNode; index?: number }) {
  const colors = ["", "blue", "purple", "green", "amber"];
  return <span className={`tag ${colors[index % colors.length]}`}>{children}</span>;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? `Request failed (${response.status})`);
  return body as T;
}

function relativeTime(value?: string) {
  if (!value) return "recently";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function plural(value: number, noun: string) {
  return `${value} ${noun}${value === 1 ? "" : "s"}`;
}

function Portal() {
  const [snapshot, setSnapshot] = useState<Snapshot>({ entities: [], owners: [], docs: [], definitions: [], scorecards: [], templates: [], activity: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState<Section>("Catalog");
  const [selectedName, setSelectedName] = useState("");
  const [selectedTab, setSelectedTab] = useState("Overview");
  const [selectedDoc, setSelectedDoc] = useState("");
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [lifecycleFilter, setLifecycleFilter] = useState("all");
  const [cardView, setCardView] = useState(false);
  const [dialog, setDialog] = useState<"create" | "edit" | "docs" | "api" | "template" | "search" | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [templateValues, setTemplateValues] = useState({ name: "", title: "", owner: "developer-experience", description: "", tags: "typescript" });
  const [templatePreview, setTemplatePreview] = useState<{ files: { path: string; preview: string }[]; warning: string; catalogEntry: Entity } | null>(null);
  const [docEdit, setDocEdit] = useState<Doc | null>(null);
  const [docText, setDocText] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [docSummary, setDocSummary] = useState("");
  const [apiText, setApiText] = useState("");
  const [apiProtocol, setApiProtocol] = useState("REST");
  const [apiVersion, setApiVersion] = useState("1.0.0");
  const [notice, setNotice] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const reload = useCallback(async () => {
    try {
      const data = await requestJson<Snapshot>("/api/bootstrap", { cache: "no-store" });
      setSnapshot(data);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to connect to the catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadInitial = async () => {
      try {
        const data = await requestJson<Snapshot>("/api/bootstrap", { cache: "no-store" });
        if (cancelled) return;
        setSnapshot(data);
        setError("");
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Unable to connect to the catalog.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadInitial();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setDialog("search");
      }
      if (event.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const entities = snapshot.entities;
  const selected = entities.find((entity) => entity.name === selectedName);
  const detailDocs = selected ? snapshot.docs.filter((doc) => doc.entity === selected.name) : [];
  const activeDoc = detailDocs.find((doc) => doc.slug === selectedDoc) ?? detailDocs[0];
  const scorecard = selected ? snapshot.scorecards.find((entry) => entry.entity === selected.name) : undefined;
  const definition = selected ? snapshot.definitions.find((entry) => entry.entity === selected.name) : undefined;
  const filteredEntities = useMemo(() => entities.filter((entity) => {
    const text = `${entity.title} ${entity.name} ${entity.description} ${entity.tags.join(" ")}`.toLowerCase();
    return (!query || text.includes(query.toLowerCase())) &&
      (kindFilter === "all" || entity.kind === kindFilter) &&
      (ownerFilter === "all" || entity.owner === ownerFilter) &&
      (lifecycleFilter === "all" || entity.lifecycle === lifecycleFilter);
  }), [entities, query, kindFilter, ownerFilter, lifecycleFilter]);
  const productionCount = entities.filter((entity) => entity.lifecycle === "production").length;
  const apiCount = entities.filter((entity) => entity.kind === "API").length;

  function navigate(section: Section) {
    setActiveSection(section);
    setSelectedName("");
    setMobileNav(false);
    setNotice("");
  }

  function openEntity(entity: Entity, tab = "Overview") {
    setSelectedName(entity.name);
    setSelectedTab(tab);
    setSelectedDoc("");
    setActiveSection("Catalog");
    setMobileNav(false);
    setNotice("");
  }

  async function saveEntity(payload: Record<string, unknown>, editing = false) {
    setBusy(true);
    setNotice("");
    try {
      const result = await requestJson<{ entity: Entity }>(editing && selected
        ? `/api/entities/${encodeURIComponent(selected.name)}`
        : "/api/entities", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      await reload();
      if (!editing) setSelectedName(result.entity.name);
      setDialog(null);
      setToast(editing ? "Catalog metadata updated" : "Component added to the catalog");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save component.");
    } finally {
      setBusy(false);
    }
  }

  async function saveDoc() {
    if (!selected) return;
    const slug = docEdit?.slug ?? docTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    setBusy(true);
    setNotice("");
    try {
      await requestJson(`/api/entities/${encodeURIComponent(selected.name)}/docs/${encodeURIComponent(slug)}`, {
        method: "PUT",
        body: JSON.stringify({ title: docTitle, summary: docSummary, content: docText }),
      });
      await reload();
      setSelectedDoc(slug);
      setDialog(null);
      setToast("TechDocs page saved");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save documentation.");
    } finally {
      setBusy(false);
    }
  }

  async function saveApi() {
    if (!selected) return;
    setBusy(true);
    setNotice("");
    try {
      await requestJson(`/api/entities/${encodeURIComponent(selected.name)}/api-definition`, {
        method: "PUT",
        body: JSON.stringify({ protocol: apiProtocol, version: apiVersion, definition: apiText, visibility: "private" }),
      });
      await reload();
      setDialog(null);
      setToast("API definition saved");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to save API definition.");
    } finally {
      setBusy(false);
    }
  }

  async function removeEntity(entity: Entity) {
    if (!window.confirm(`Delete “${entity.title}” and its catalog docs, API definition, and scorecard? This cannot be undone.`)) return;
    setBusy(true);
    setNotice("");
    try {
      await requestJson(`/api/entities/${encodeURIComponent(entity.name)}`, { method: "DELETE" });
      await reload();
      setSelectedName("");
      setToast("Catalog entity deleted");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to delete catalog entity.");
    } finally {
      setBusy(false);
    }
  }

  async function previewTemplate() {
    setBusy(true);
    setNotice("");
    try {
      const result = await requestJson<{ files: { path: string; preview: string }[]; warning: string; catalogEntry: Entity }>(`/api/templates/${encodeURIComponent(templateName)}/preview`, {
        method: "POST",
        body: JSON.stringify({ ...templateValues, tags: templateValues.tags.split(",").map((tag) => tag.trim()).filter(Boolean) }),
      });
      setTemplatePreview(result);
      setToast("Preview generated · nothing was executed");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to preview template.");
    } finally {
      setBusy(false);
    }
  }

  async function createTemplateEntry() {
    setBusy(true);
    setNotice("");
    try {
      const result = await requestJson<{ entity: Entity; simulation: string }>(`/api/templates/${encodeURIComponent(templateName)}/create`, {
        method: "POST",
        body: JSON.stringify({ ...templateValues, tags: templateValues.tags.split(",").map((tag) => tag.trim()).filter(Boolean) }),
      });
      await reload();
      setSelectedName(result.entity.name);
      setActiveSection("Catalog");
      setDialog(null);
      setTemplatePreview(null);
      setToast("Local catalog entry created · no code was scaffolded");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Unable to create catalog entry.");
    } finally {
      setBusy(false);
    }
  }

  function startDocEdit(doc?: Doc) {
    setDocEdit(doc ?? null);
    setDocTitle(doc?.title ?? "");
    setDocSummary(doc?.summary ?? "");
    setDocText(doc?.content ?? "# New documentation page\n\nAdd helpful service documentation for your team.");
    setNotice("");
    setDialog("docs");
  }

  function startApiEdit() {
    setApiText(definition?.definition ?? "openapi: 3.0.3\ninfo:\n  title: Service API\n  version: 1.0.0\npaths: {}");
    setApiProtocol(definition?.protocol ?? "REST");
    setApiVersion(definition?.version ?? "1.0.0");
    setNotice("");
    setDialog("api");
  }

  function startTemplate(template: Template) {
    setTemplateName(template.name);
    setTemplateValues({ name: "", title: "", owner: "developer-experience", description: "", tags: template.tags.slice(0, 2).join(", ") });
    setTemplatePreview(null);
    setNotice("");
    setDialog("template");
  }

  function selectNavigation(section: Section) {
    navigate(section);
  }

  function pageTitle() {
    if (selected) return selected.title;
    return activeSection;
  }

  const sidebar = (
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand">
        <span className="brand-mark"><Icon name="cube" size={18} /></span>
        <span className="brand-name">Backstage</span>
        <span className="brand-label">Northstar</span>
      </div>
      <button className="workspace-switch" onClick={() => setToast("Northstar Engineering workspace")}>
        <span className="workspace-avatar">N</span>
        <span className="workspace-copy"><strong>Northstar Engineering</strong><span>Developer portal</span></span>
        <Icon name="chevron" size={13} />
      </button>
      <nav className="side-section" aria-label="Main navigation">
        <p className="side-label">Discover</p>
        <SideLink label="Catalog" icon="grid" active={activeSection === "Catalog" && !selected} count={entities.length} onClick={() => selectNavigation("Catalog")} />
        <SideLink label="Dependency graph" icon="graph" active={activeSection === "Dependency graph"} onClick={() => selectNavigation("Dependency graph")} />
        <SideLink label="APIs" icon="api" active={activeSection === "APIs"} count={apiCount} onClick={() => selectNavigation("APIs")} />
        <SideLink label="TechDocs" icon="docs" active={activeSection === "TechDocs"} count={snapshot.docs.length} onClick={() => selectNavigation("TechDocs")} />
        <p className="side-label" style={{ marginTop: 21 }}>Build &amp; operate</p>
        <SideLink label="Scorecards" icon="shield" active={activeSection === "Scorecards"} onClick={() => selectNavigation("Scorecards")} />
        <SideLink label="Templates" icon="template" active={activeSection === "Templates"} count={snapshot.templates.length} onClick={() => selectNavigation("Templates")} />
        <SideLink label="Activity" icon="activity" active={activeSection === "Activity"} onClick={() => selectNavigation("Activity")} />
      </nav>
      <div className="side-bottom">
        <div className="health"><span className="health-dot" />Catalog is operational</div>
        <div className="side-footer">Northstar Internal Platform · v1.0</div>
      </div>
    </aside>
  );

  if (loading) {
    return <div className="app-shell">{sidebar}<main className="main-area"><Topbar onSearch={() => setDialog("search")} onMenu={() => setMobileNav(true)} /><div className="loading-state">Connecting to the Northstar catalog…</div></main></div>;
  }

  if (error) {
    return (
      <div className="app-shell">{sidebar}<main className="main-area"><Topbar onSearch={() => setDialog("search")} onMenu={() => setMobileNav(true)} />
        <div className="content"><div className="error-state panel"><strong>Catalog connection unavailable</strong><p>{error}</p><button className="button primary" onClick={() => { setLoading(true); void reload(); }}>Retry connection</button></div></div>
      </main></div>
    );
  }

  return (
    <div className="app-shell">
      {sidebar}
      <div className={`mobile-overlay ${mobileNav ? "visible" : ""}`} onClick={() => setMobileNav(false)} aria-hidden="true" />
      <main className="main-area">
        <Topbar
          title={pageTitle()}
          onSearch={() => { setGlobalSearch(""); setDialog("search"); }}
          onMenu={() => setMobileNav(true)}
          onHome={() => { setSelectedName(""); setActiveSection("Catalog"); }}
        />
        <div className="content">
          {selected ? (
            <EntityDetail
              entity={selected}
              owners={snapshot.owners}
              entities={entities}
              docs={detailDocs}
              activeDoc={activeDoc}
              scorecard={scorecard}
              definition={definition}
              notice={notice}
              tab={selectedTab}
              setTab={setSelectedTab}
              setDoc={setSelectedDoc}
              onBack={() => setSelectedName("")}
              onEdit={() => { setNotice(""); setDialog("edit"); }}
              onDelete={() => void removeEntity(selected)}
              onEditDoc={startDocEdit}
              onNewDoc={() => startDocEdit()}
              onEditApi={startApiEdit}
              onOpen={openEntity}
            />
          ) : activeSection === "Catalog" ? (
            <CatalogPage
              entities={filteredEntities}
              owners={snapshot.owners}
              total={entities.length}
              query={query}
              setQuery={setQuery}
              kindFilter={kindFilter}
              setKindFilter={setKindFilter}
              ownerFilter={ownerFilter}
              setOwnerFilter={setOwnerFilter}
              lifecycleFilter={lifecycleFilter}
              setLifecycleFilter={setLifecycleFilter}
              cardView={cardView}
              setCardView={setCardView}
              productionCount={productionCount}
              apiCount={apiCount}
              onOpen={openEntity}
              onCreate={() => { setNotice(""); setDialog("create"); }}
            />
          ) : activeSection === "Dependency graph" ? (
            <GraphPage entities={entities} onOpen={openEntity} />
          ) : activeSection === "APIs" ? (
            <ApiPage entities={entities} definitions={snapshot.definitions} owners={snapshot.owners} onOpen={openEntity} />
          ) : activeSection === "TechDocs" ? (
            <DocsPage docs={snapshot.docs} entities={entities} onOpen={openEntity} />
          ) : activeSection === "Scorecards" ? (
            <ScorecardsPage entities={entities} scorecards={snapshot.scorecards} owners={snapshot.owners} onOpen={openEntity} />
          ) : activeSection === "Templates" ? (
            <TemplatesPage templates={snapshot.templates} onStart={startTemplate} />
          ) : (
            <ActivityPage activity={snapshot.activity} />
          )}
        </div>
      </main>
      {dialog === "create" || dialog === "edit" ? (
        <EntityDialog
          entity={dialog === "edit" ? selected : undefined}
          owners={snapshot.owners}
          busy={busy}
          notice={notice}
          onClose={() => setDialog(null)}
          onSave={(payload) => void saveEntity(payload, dialog === "edit")}
        />
      ) : null}
      {dialog === "docs" && selected ? (
        <Modal title={docEdit ? "Edit TechDocs page" : "Add TechDocs page"} onClose={() => setDialog(null)}>
          <div className="field"><label htmlFor="doc-title">Page title</label><input id="doc-title" value={docTitle} onChange={(event) => setDocTitle(event.target.value)} placeholder="Getting started" /></div>
          <div className="field" style={{ marginTop: 11 }}><label htmlFor="doc-summary">Summary</label><input id="doc-summary" value={docSummary} onChange={(event) => setDocSummary(event.target.value)} placeholder="A short overview for the team" /></div>
          <div className="field" style={{ marginTop: 11 }}><label htmlFor="doc-body">Markdown content</label><textarea id="doc-body" rows={10} value={docText} onChange={(event) => setDocText(event.target.value)} /></div>
          <Notice message={notice} />
          <div className="modal-foot"><button className="button" onClick={() => setDialog(null)}>Cancel</button><button className="button primary" disabled={busy || !docTitle.trim() || !docText.trim()} onClick={() => void saveDoc()}>{busy ? "Saving…" : "Save page"}</button></div>
        </Modal>
      ) : null}
      {dialog === "api" && selected ? (
        <Modal title="Edit API definition" wide onClose={() => setDialog(null)}>
          <p className="page-subtitle" style={{ margin: "0 0 13px" }}>Catalog metadata only. Definitions are stored as text and are not executed.</p>
          <div className="template-form">
            <div className="field"><label htmlFor="api-protocol">Protocol</label><select id="api-protocol" value={apiProtocol} onChange={(event) => setApiProtocol(event.target.value)}>{["REST", "GraphQL", "gRPC", "AsyncAPI"].map((item) => <option key={item}>{item}</option>)}</select></div>
            <div className="field"><label htmlFor="api-version">Version</label><input id="api-version" value={apiVersion} onChange={(event) => setApiVersion(event.target.value)} /></div>
          </div>
          <div className="field"><label htmlFor="api-definition">Definition text</label><textarea id="api-definition" rows={16} value={apiText} onChange={(event) => setApiText(event.target.value)} /></div>
          <Notice message={notice} />
          <div className="modal-foot"><button className="button" onClick={() => setDialog(null)}>Cancel</button><button className="button primary" disabled={busy || !apiText.trim()} onClick={() => void saveApi()}>{busy ? "Saving…" : "Save definition"}</button></div>
        </Modal>
      ) : null}
      {dialog === "template" ? (
        <TemplateDialog
          template={snapshot.templates.find((item) => item.name === templateName)}
          owners={snapshot.owners}
          values={templateValues}
          setValues={setTemplateValues}
          preview={templatePreview}
          notice={notice}
          busy={busy}
          onPreview={() => void previewTemplate()}
          onCreate={() => void createTemplateEntry()}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === "search" ? (
        <SearchDialog
          query={globalSearch}
          setQuery={setGlobalSearch}
          entities={entities}
          onClose={() => setDialog(null)}
          onOpen={(entity) => { setDialog(null); openEntity(entity); }}
          onSection={(section) => { setDialog(null); navigate(section); }}
        />
      ) : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}

function Topbar({ title, onSearch, onMenu, onHome }: { title?: string; onSearch: () => void; onMenu: () => void; onHome?: () => void }) {
  return (
    <header className="topbar">
      <button className="icon-button menu-toggle" aria-label="Open navigation" onClick={onMenu}><Icon name="menu" /></button>
      <div className="crumbs"><button className="button subtle small" onClick={onHome}>Northstar</button><Icon name="chevron" size={12} /><span className="crumb-current">{title ?? "Catalog"}</span></div>
      <button className="search-trigger" onClick={onSearch}><Icon name="search" size={14} /><span>Search catalog, APIs, docs…</span><kbd>⌘ K</kbd></button>
      <div className="top-actions">
        <button className="icon-button optional" aria-label="Catalog database" title="Local catalog database"><Icon name="database" size={15} /></button>
        <button className="icon-button optional" aria-label="Notifications" title="No new notifications"><Icon name="bell" size={15} /></button>
        <span className="avatar" title="Alex Morgan">AM</span>
      </div>
    </header>
  );
}

function SideLink({ label, icon, active, count, onClick }: { label: string; icon: string; active: boolean; count?: number; onClick: () => void }) {
  return <button className={`side-link ${active ? "active" : ""}`} onClick={onClick}><span className="side-icon"><Icon name={icon} size={15} /></span><span>{label}</span>{count !== undefined ? <span className="nav-count">{count}</span> : null}</button>;
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="page-subtitle">{subtitle}</p></div>{action}</div>;
}

function CatalogPage(props: {
  entities: Entity[];
  owners: Owner[];
  total: number;
  query: string;
  setQuery: (value: string) => void;
  kindFilter: string;
  setKindFilter: (value: string) => void;
  ownerFilter: string;
  setOwnerFilter: (value: string) => void;
  lifecycleFilter: string;
  setLifecycleFilter: (value: string) => void;
  cardView: boolean;
  setCardView: (value: boolean) => void;
  productionCount: number;
  apiCount: number;
  onOpen: (entity: Entity) => void;
  onCreate: () => void;
}) {
  const { entities, owners, total, query, setQuery, kindFilter, setKindFilter, ownerFilter, setOwnerFilter, lifecycleFilter, setLifecycleFilter, cardView, setCardView, productionCount, apiCount, onOpen, onCreate } = props;
  return <>
    <PageHeading eyebrow="Northstar engineering" title="Software catalog" subtitle="Explore the services, APIs, and systems that make up our platform." action={<button className="button primary" onClick={onCreate}><Icon name="plus" size={14} /> Register entity</button>} />
    <div className="stats-row">
      <StatCard label="Catalog entities" value={total} note="+2 this month" icon="grid" />
      <StatCard label="Production" value={productionCount} note="Across all teams" icon="check" />
      <StatCard label="API definitions" value={apiCount} note="OpenAPI &amp; GraphQL" icon="api" />
      <StatCard label="Owner teams" value={owners.length} note="Maintaining services" icon="activity" />
    </div>
    <div className="catalog-toolbar">
      <div className="filter-search"><Icon name="search" size={14} /><input aria-label="Search catalog" placeholder="Search by name, tag, or description…" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd style={{ color: "#777b83", fontSize: 9 }}>⌘ K</kbd></div>
      <select className="select" aria-label="Filter by kind" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}><option value="all">All kinds</option><option>Component</option><option>API</option><option>System</option><option>Resource</option></select>
      <select className="select" aria-label="Filter by owner" value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}><option value="all">All owners</option>{owners.map((owner) => <option key={owner.slug} value={owner.slug}>{owner.name}</option>)}</select>
      <select className="select" aria-label="Filter by lifecycle" value={lifecycleFilter} onChange={(event) => setLifecycleFilter(event.target.value)}><option value="all">All lifecycles</option><option value="production">Production</option><option value="experimental">Experimental</option><option value="deprecated">Deprecated</option></select>
      <div className="view-toggle"><button className={!cardView ? "selected" : ""} aria-label="Table view" onClick={() => setCardView(false)}><Icon name="list" size={13} /></button><button className={cardView ? "selected" : ""} aria-label="Card view" onClick={() => setCardView(true)}><Icon name="layout" size={13} /></button></div>
    </div>
    <div className="catalog-meta"><span>Showing {entities.length} of {total} entities</span><span><Icon name="filter" size={12} /> <span style={{ marginLeft: 4 }}>Updated recently</span></span></div>
    {entities.length === 0 ? <div className="empty-state panel"><strong>No catalog entities found</strong><span>Try changing your search or filters, or register a new component.</span></div> : cardView ? (
      <div className="grid-cards">{entities.map((entity) => <EntityCard key={entity.name} entity={entity} owners={owners} onClick={() => onOpen(entity)} />)}</div>
    ) : (
      <div className="catalog-table-wrap">
        <table className="catalog-table">
          <thead><tr><th>Entity</th><th>Owner</th><th>Lifecycle</th><th>Tags</th><th>System</th><th aria-label="Actions" /></tr></thead>
          <tbody>{entities.map((entity) => <tr key={entity.name} onClick={() => onOpen(entity)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") onOpen(entity); }}>
            <td><div className="entity-cell"><Glyph entity={entity} /><span><span className="entity-title">{entity.title}</span><span className="entity-name">{entity.kind.toLowerCase()} · {entity.name}</span></span></div></td>
            <td><OwnerChip slug={entity.owner} owners={owners} /></td>
            <td><Lifecycle value={entity.lifecycle} /></td>
            <td><span className="tag-list">{entity.tags.slice(0, 3).map((tag, index) => <Tag key={tag} index={index}>{tag}</Tag>)}{entity.tags.length > 3 ? <span className="entity-name">+{entity.tags.length - 3}</span> : null}</span></td>
            <td><span className="entity-name" style={{ color: "#a6a9b0" }}>{entity.system}</span></td>
            <td><Icon name="dots" size={15} /></td>
          </tr>)}</tbody>
        </table>
      </div>
    )}
    <div style={{ marginTop: 12, color: "#747881", fontSize: 9 }}>Catalog entries are fictional demo data stored in the local MongoDB database.</div>
  </>;
}

function StatCard({ label, value, note, icon }: { label: string; value: number; note: string; icon: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon name={icon} size={14} className="stat-icon" /></div><div className="stat-value">{value}<span className="stat-note">{note}</span></div></div>;
}

function EntityCard({ entity, owners, onClick }: { entity: Entity; owners: Owner[]; onClick: () => void }) {
  return <article className="entity-card" role="button" tabIndex={0} onClick={onClick} onKeyDown={(event) => { if (event.key === "Enter") onClick(); }}>
    <div className="card-head"><Glyph entity={entity} /><span style={{ flex: 1 }}><span className="entity-title">{entity.title}</span><span className="entity-name">{entity.name}</span></span><Icon name="dots" size={14} /></div>
    <p>{entity.description}</p>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 7 }}><OwnerChip slug={entity.owner} owners={owners} /><Lifecycle value={entity.lifecycle} /></div>
    <div className="tag-list" style={{ marginTop: 11 }}>{entity.tags.slice(0, 3).map((tag, index) => <Tag key={tag} index={index}>{tag}</Tag>)}</div>
  </article>;
}

function EntityDetail(props: {
  entity: Entity;
  owners: Owner[];
  entities: Entity[];
  docs: Doc[];
  activeDoc?: Doc;
  scorecard?: Scorecard;
  definition?: Definition;
  notice: string;
  tab: string;
  setTab: (tab: string) => void;
  setDoc: (slug: string) => void;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEditDoc: (doc: Doc) => void;
  onNewDoc: () => void;
  onEditApi: () => void;
  onOpen: (entity: Entity) => void;
}) {
  const { entity, owners, entities, docs, activeDoc, scorecard, definition, notice, tab, setTab, setDoc, onBack, onEdit, onDelete, onEditDoc, onNewDoc, onEditApi, onOpen } = props;
  const tabs = ["Overview", "Dependencies", "TechDocs", "Scorecard"];
  if (entity.kind === "API") tabs.push("Definition");
  const directDeps = entity.dependsOn.map((name) => entities.find((item) => item.name === name)).filter((item): item is Entity => Boolean(item));
  const usedBy = entities.filter((item) => item.dependsOn.includes(entity.name));
  return <>
    <button className="button subtle small" onClick={onBack} style={{ margin: "-4px 0 14px -9px" }}><Icon name="back" size={14} /> Back to catalog</button>
    <div className="detail-heading">
      <div className="detail-ident"><Glyph entity={entity} size={19} /><div><h1 className="detail-title">{entity.title}</h1><p className="detail-subtitle">{entity.kind} · {entity.name}</p></div></div>
      <div className="detail-actions"><button className="button" onClick={onEdit}><Icon name="pencil" size={13} /> Edit metadata</button><button className="button danger" onClick={onDelete}>Delete</button>{entity.repoUrl ? <button className="button" onClick={() => window.alert("Repository URL is a fictional demo reference.")}><Icon name="external" size={13} /> Repository</button> : null}</div>
    </div>
    <Notice message={notice} />
    <div className="entity-summary">
      <section className="panel"><div className="panel-header"><span className="panel-title">About</span><Lifecycle value={entity.lifecycle} /></div><div className="panel-body"><p className="description">{entity.description || "No description has been added."}</p><div className="tag-list" style={{ marginTop: 12 }}>{entity.tags.map((tag, index) => <Tag key={tag} index={index}>{tag}</Tag>)}</div></div></section>
      <section className="panel"><div className="panel-header"><span className="panel-title">Ownership &amp; metadata</span></div><div className="panel-body"><div className="properties">
        <div><div className="property-label">Owner</div><div className="property-value"><OwnerChip slug={entity.owner} owners={owners} /></div></div>
        <div><div className="property-label">System</div><div className="property-value">{entity.system}</div></div>
        <div><div className="property-label">Lifecycle</div><div className="property-value"><Lifecycle value={entity.lifecycle} /></div></div>
        <div><div className="property-label">Dependencies</div><div className="property-value">{plural(directDeps.length, "entity")}</div></div>
      </div></div></section>
    </div>
    <div className="tabs" role="tablist">{tabs.map((item) => <button key={item} role="tab" aria-selected={tab === item} className={`tab ${tab === item ? "active" : ""}`} onClick={() => setTab(item)}>{item}{item === "TechDocs" && docs.length ? ` · ${docs.length}` : ""}</button>)}</div>
    <div className="tab-content">
      {tab === "Overview" ? <OverviewTab entity={entity} docs={docs} scorecard={scorecard} deps={directDeps} owners={owners} onOpen={onOpen} onTab={setTab} /> : null}
      {tab === "Dependencies" ? <DependencyTab entity={entity} deps={directDeps} usedBy={usedBy} onOpen={onOpen} /> : null}
      {tab === "TechDocs" ? <DocsTab entity={entity} docs={docs} activeDoc={activeDoc} setDoc={setDoc} onEdit={onEditDoc} onNew={onNewDoc} /> : null}
      {tab === "Scorecard" ? <ScorecardTab entity={entity} scorecard={scorecard} /> : null}
      {tab === "Definition" && entity.kind === "API" ? <DefinitionTab entity={entity} definition={definition} onEdit={onEditApi} /> : null}
    </div>
  </>;
}

function OverviewTab({ entity, docs, scorecard, deps, owners, onOpen, onTab }: { entity: Entity; docs: Doc[]; scorecard?: Scorecard; deps: Entity[]; owners: Owner[]; onOpen: (entity: Entity) => void; onTab: (tab: string) => void }) {
  const checks = scorecard?.checks ?? [];
  const passed = checks.filter((check) => check.status === "passing").length;
  return <div className="entity-summary" style={{ gridTemplateColumns: "1.3fr 1fr" }}>
    <section className="panel"><div className="panel-header"><span className="panel-title">Dependency graph</span><button className="button subtle small" onClick={() => onTab("Dependencies")}>View graph <Icon name="arrow" size={12} /></button></div><div className="panel-body">
      {deps.length ? <div className="dep-list">{deps.slice(0, 4).map((dep) => <button className="dep-card" key={dep.name} onClick={() => onOpen(dep)}><Glyph entity={dep} /><span className="dep-name">{dep.title}<span className="entity-name">{dep.name}</span></span><span className="dep-direction">depends on</span></button>)}</div> : <div className="empty-state" style={{ padding: 18 }}>No dependencies are registered.</div>}
      {entity.dependsOn.length > deps.length ? <p className="entity-name" style={{ marginTop: 9 }}>Some dependency records are not in the current catalog.</p> : null}
    </div></section>
    <section className="panel"><div className="panel-header"><span className="panel-title">Scorecard</span><button className="button subtle small" onClick={() => onTab("Scorecard")}>View all <Icon name="arrow" size={12} /></button></div><div className="panel-body">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}><strong style={{ fontSize: 16 }}>{checks.length ? `${passed} / ${checks.length}` : "—"}</strong><span className="entity-name">checks passing</span></div>
      {(checks.slice(0, 3)).map((check) => <div key={check.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", color: "#b9bbc2", fontSize: 10 }}><span style={{ color: check.status === "passing" ? "#73d79d" : "#e6bb65" }}>{check.status === "passing" ? "✓" : "!"}</span>{check.title}</div>)}
      {!checks.length ? <p className="entity-name">No scorecard checks have been added.</p> : null}
    </div></section>
    <section className="panel"><div className="panel-header"><span className="panel-title">TechDocs</span><button className="button subtle small" onClick={() => onTab("TechDocs")}>Browse <Icon name="arrow" size={12} /></button></div><div className="panel-body">
      {docs.length ? docs.slice(0, 3).map((doc) => <div key={doc.slug} className="activity-item" style={{ padding: "6px 0", border: 0 }}><span className="activity-bullet"><Icon name="docs" size={12} /></span><div className="activity-copy"><strong>{doc.title}</strong><span style={{ display: "block", marginTop: 2, color: "#858992" }}>{doc.summary}</span></div></div>) : <div className="empty-state" style={{ padding: 16 }}>No documentation is attached yet.</div>}
    </div></section>
    <section className="panel"><div className="panel-header"><span className="panel-title">Owner team</span></div><div className="panel-body">{(() => { const owner = owners.find((item) => item.slug === entity.owner); return <><OwnerChip slug={entity.owner} owners={owners} /><p className="page-subtitle">{owner?.description ?? "Service owner team."}</p><div style={{ marginTop: 10, color: "#8d9199", fontSize: 9 }}>{owner?.members?.join(" · ")}</div></>; })()}</div></section>
  </div>;
}

function DependencyTab({ entity, deps, usedBy, onOpen }: { entity: Entity; deps: Entity[]; usedBy: Entity[]; onOpen: (entity: Entity) => void }) {
  const neighbors = [...deps, ...usedBy];
  const position = (index: number) => ({ left: `${18 + (index % 3) * 32}%`, top: `${25 + Math.floor(index / 3) * 42}%` });
  return <div className="graph-layout">
    <div className="graph-canvas">
      <svg className="graph-svg" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-label="Service dependency connections">
        {neighbors.map((item, index) => <line key={item.name} className="graph-edge" x1="500" y1="250" x2={190 + (index % 3) * 310} y2={125 + Math.floor(index / 3) * 215} />)}
      </svg>
      <button className="graph-node active" style={{ left: "42%", top: "42%" }} onClick={() => onOpen(entity)}><Glyph entity={entity} /><span><span className="graph-node-name">{entity.title}</span><span className="graph-node-kind">Current entity</span></span></button>
      {neighbors.map((item, index) => <button key={item.name} className="graph-node" style={position(index)} onClick={() => onOpen(item)}><Glyph entity={item} /><span><span className="graph-node-name">{item.title}</span><span className="graph-node-kind">{deps.some((dep) => dep.name === item.name) ? "Depends on" : "Used by"}</span></span></button>)}
      {neighbors.length === 0 ? <div className="empty-state" style={{ position: "absolute", inset: "40% 0 auto" }}>No dependency relationships are registered.</div> : null}
    </div>
    <section className="panel"><div className="panel-header"><span className="panel-title">Connections</span><span className="tag">{neighbors.length}</span></div><div className="panel-body">
      <p className="eyebrow" style={{ margin: "0 0 7px" }}>Depends on</p>{deps.length ? deps.map((item) => <button className="dep-card" style={{ width: "100%", marginBottom: 6 }} key={item.name} onClick={() => onOpen(item)}><Glyph entity={item} /><span className="dep-name">{item.title}</span><Icon name="chevron" size={13} /></button>) : <p className="entity-name" style={{ marginBottom: 13 }}>No dependencies</p>}
      <p className="eyebrow" style={{ margin: "16px 0 7px" }}>Used by</p>{usedBy.length ? usedBy.map((item) => <button className="dep-card" style={{ width: "100%", marginBottom: 6 }} key={item.name} onClick={() => onOpen(item)}><Glyph entity={item} /><span className="dep-name">{item.title}</span><Icon name="chevron" size={13} /></button>) : <p className="entity-name">No catalog consumers</p>}
    </div></section>
  </div>;
}

function DocsTab({ entity, docs, activeDoc, setDoc, onEdit, onNew }: { entity: Entity; docs: Doc[]; activeDoc?: Doc; setDoc: (slug: string) => void; onEdit: (doc: Doc) => void; onNew: () => void }) {
  return <section className="panel">
    <div className="panel-header"><span className="panel-title">Documentation for {entity.name}</span><button className="button small" onClick={onNew}><Icon name="plus" size={12} /> Add page</button></div>
    <div className="docs-layout">
      <div className="docs-sidebar">{docs.map((doc) => <button key={doc.slug} className={`docs-item ${activeDoc?.slug === doc.slug ? "active" : ""}`} onClick={() => setDoc(doc.slug)}><Icon name="docs" size={12} /> <span style={{ marginLeft: 6 }}>{doc.title}</span></button>)}{docs.length === 0 ? <span className="entity-name">No pages yet</span> : null}</div>
      {activeDoc ? <article className="docs-article"><div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}><div><h2>{activeDoc.title}</h2><p style={{ marginTop: 0 }}>{activeDoc.summary}</p></div><button className="button small" onClick={() => onEdit(activeDoc)}><Icon name="pencil" size={12} /> Edit</button></div><Markdown content={activeDoc.content} /></article> : <div className="empty-state"><strong>Documentation is ready for your team</strong><span>Create your first TechDocs page to document this component.</span><div style={{ marginTop: 12 }}><button className="button primary" onClick={onNew}>Add TechDocs page</button></div></div>}
    </div>
  </section>;
}

function Markdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) { blocks.push(<ul key={`list-${blocks.length}`}>{list.map((line, index) => <li key={`${line}-${index}`}>{line}</li>)}</ul>); list = []; }
  };
  lines.forEach((line, index) => {
    if (line.startsWith("- ") || line.startsWith("* ")) { list.push(line.slice(2)); return; }
    flush();
    if (!line.trim()) return;
    if (line.startsWith("### ")) blocks.push(<h3 key={index}>{line.slice(4)}</h3>);
    else if (line.startsWith("## ")) blocks.push(<h3 key={index}>{line.slice(3)}</h3>);
    else if (line.startsWith("# ")) return;
    else blocks.push(<p key={index}>{line.replace(/\*\*(.*?)\*\*/g, "$1")}</p>);
  });
  flush();
  return <div>{blocks}</div>;
}

function ScorecardTab({ entity, scorecard }: { entity: Entity; scorecard?: Scorecard }) {
  const checks = scorecard?.checks ?? [];
  const passed = checks.filter((check) => check.status === "passing").length;
  return <section className="panel"><div className="panel-header"><span className="panel-title">Service scorecard</span><span className="tag green">{passed} / {checks.length} passing</span></div>
    {checks.length ? <div className="panel-body"><div className="checks">{checks.map((check) => <CheckRow key={check.id} check={check} />)}</div><p className="entity-name" style={{ marginTop: 12 }}>Last reviewed {relativeTime(scorecard?.lastReviewed)}</p></div> : <div className="empty-state"><strong>No scorecard checks found</strong><span>Scorecard checks will appear here as they are configured.</span></div>}
    <div className="panel-header"><span className="panel-title">Scorecard context</span></div><div className="panel-body"><p className="description">Checks provide a lightweight view of catalog health for <strong>{entity.title}</strong>. This reference uses static example criteria and does not connect to CI or production systems.</p></div>
  </section>;
}

function CheckRow({ check }: { check: Check }) {
  return <div className="check-row"><span className={`check-icon ${check.status === "passing" ? "" : "warn"}`}>{check.status === "passing" ? "✓" : "!"}</span><div className="check-copy"><strong>{check.title}</strong><span>{check.description}</span></div><Tag index={check.status === "passing" ? 3 : 4}>{check.status}</Tag><span className="entity-name">{check.category}</span></div>;
}

function DefinitionTab({ entity, definition, onEdit }: { entity: Entity; definition?: Definition; onEdit: () => void }) {
  return <section className="panel"><div className="panel-header"><span className="panel-title">API definition</span><div style={{ display: "flex", gap: 8, alignItems: "center" }}><span className="tag blue">{definition?.protocol ?? "REST"}</span><span className="entity-name">v{definition?.version ?? "1.0.0"}</span><button className="button small" onClick={onEdit}><Icon name="pencil" size={12} /> Edit</button></div></div>
    <div className="panel-body"><p className="page-subtitle" style={{ margin: "0 0 10px" }}>{entity.title} · {definition?.visibility ?? "private"} contract</p><pre className="code-block">{definition?.definition ?? "No API definition has been saved yet."}</pre><p className="entity-name" style={{ marginTop: 10 }}>Stored as editable text metadata. No schema generation or execution.</p></div>
  </section>;
}

function GraphPage({ entities, onOpen }: { entities: Entity[]; onOpen: (entity: Entity) => void }) {
  const [focus, setFocus] = useState("all");
  const visible = focus === "all" ? entities.filter((entity) => entity.kind === "Component" || entity.kind === "API") : entities.filter((entity) => entity.name === focus || entity.dependsOn.includes(focus));
  const positions = visible.map((entity, index) => ({ entity, x: 150 + (index % 4) * 225, y: 80 + Math.floor(index / 4) * 170 }));
  const byName = new Map(positions.map((point) => [point.entity.name, point]));
  return <>
    <PageHeading eyebrow="Architecture" title="Dependency graph" subtitle="Trace component relationships across the Northstar platform." action={<select className="select" aria-label="Focus graph on entity" value={focus} onChange={(event) => setFocus(event.target.value)}><option value="all">All components</option>{entities.map((entity) => <option key={entity.name} value={entity.name}>{entity.title}</option>)}</select>} />
    <div className="graph-layout"><div className="graph-canvas" style={{ minHeight: 470 }}>
      <svg className="graph-svg" viewBox="0 0 1000 470" preserveAspectRatio="none">{positions.flatMap(({ entity, x, y }) => entity.dependsOn.map((dep) => { const target = byName.get(dep); return target ? <line key={`${entity.name}-${dep}`} className="graph-edge" x1={x + 70} y1={y + 28} x2={target.x + 70} y2={target.y + 28} /> : null; }))}</svg>
      {positions.map(({ entity, x, y }) => <button key={entity.name} className="graph-node" style={{ left: `${x / 10}%`, top: `${y / 4.7}%` }} onClick={() => onOpen(entity)}><Glyph entity={entity} /><span><span className="graph-node-name">{entity.title}</span><span className="graph-node-kind">{entity.kind.toLowerCase()} · {entity.name}</span></span></button>)}
      {positions.length === 0 ? <div className="empty-state">No graph nodes for this filter.</div> : null}
    </div><section className="panel"><div className="panel-header"><span className="panel-title">Graph legend</span></div><div className="panel-body"><div className="check-row"><span className="entity-glyph"><Icon name="cube" size={13} /></span><div className="check-copy"><strong>Component</strong><span>Service or library catalog entity</span></div></div><div className="check-row" style={{ marginTop: 7 }}><span className="entity-glyph api"><Icon name="api" size={13} /></span><div className="check-copy"><strong>API</strong><span>Contract or interface record</span></div></div><div className="check-row" style={{ marginTop: 7 }}><span style={{ width: 18, borderTop: "1px dashed #73798b" }} /><div className="check-copy"><strong>Depends on</strong><span>Directed catalog relationship</span></div></div><p className="page-subtitle" style={{ marginTop: 14 }}>Graph relationships are illustrative catalog metadata.</p></div></section></div>
  </>;
}

function ApiPage({ entities, definitions, owners, onOpen }: { entities: Entity[]; definitions: Definition[]; owners: Owner[]; onOpen: (entity: Entity, tab?: string) => void }) {
  const apis = entities.filter((entity) => entity.kind === "API");
  return <>
    <PageHeading eyebrow="Interfaces" title="API catalog" subtitle="Discover service contracts, protocols, and owning teams." />
    <div className="stats-row"><StatCard label="Registered APIs" value={apis.length} note="Catalog contracts" icon="api" /><StatCard label="With definitions" value={definitions.length} note="Editable metadata" icon="docs" /><StatCard label="Protocols" value={new Set(definitions.map((item) => item.protocol)).size} note="REST, GraphQL &amp; more" icon="grid" /><StatCard label="Visibility" value={definitions.filter((item) => item.visibility === "public").length} note="Public contracts" icon="external" /></div>
    <section className="panel"><div className="panel-header"><span className="panel-title">Registered API definitions</span><span className="entity-name">{apis.length} APIs</span></div>
      <div className="api-row" style={{ color: "#888b93", fontSize: 9, textTransform: "uppercase" }}><span>Type</span><span>API</span><span>Version</span><span>Owner</span></div>
      {apis.map((entity) => { const definition = definitions.find((item) => item.entity === entity.name); return <button key={entity.name} className="api-row" style={{ width: "100%", border: 0, borderBottom: "1px solid #2c2e33", background: "transparent", textAlign: "left", cursor: "pointer" }} onClick={() => onOpen(entity, "Definition")}><span className={`method ${definition?.protocol === "REST" ? "" : "post"}`}>{definition?.protocol ?? "API"}</span><span><span className="api-path">{entity.title}</span><span className="entity-name" style={{ display: "block", marginTop: 4 }}>{entity.name} · {entity.description}</span></span><span className="api-version">v{definition?.version ?? "—"}</span><OwnerChip slug={entity.owner} owners={owners} /></button>; })}
      {!apis.length ? <div className="empty-state"><strong>No APIs in the catalog</strong><span>Register an API entity to add a contract.</span></div> : null}
    </section>
  </>;
}

function DocsPage({ docs, entities, onOpen }: { docs: Doc[]; entities: Entity[]; onOpen: (entity: Entity, tab?: string) => void }) {
  return <>
    <PageHeading eyebrow="Knowledge base" title="TechDocs" subtitle="Documentation associated with services and teams." />
    <section className="panel"><div className="panel-header"><span className="panel-title">Published documentation</span><span className="entity-name">{docs.length} pages</span></div>
      {docs.map((doc) => { const entity = entities.find((item) => item.name === doc.entity); return <button className="activity-item" key={`${doc.entity}-${doc.slug}`} style={{ width: "100%", border: 0, borderBottom: "1px solid #2b2d32", background: "transparent", textAlign: "left", cursor: entity ? "pointer" : "default" }} onClick={() => entity && onOpen(entity, "TechDocs")}><span className="activity-bullet"><Icon name="docs" size={13} /></span><div className="activity-copy"><strong>{doc.title}</strong><span style={{ display: "block", marginTop: 3, color: "#92969e" }}>{doc.summary}</span><span className="entity-name" style={{ display: "block", marginTop: 5 }}>{entity?.title ?? doc.entity} · updated {relativeTime(doc.updatedAt)}</span></div><Icon name="arrow" size={13} /></button>; })}
      {!docs.length ? <div className="empty-state"><strong>No TechDocs pages yet</strong><span>Add documentation from an entity detail page.</span></div> : null}
    </section>
  </>;
}

function ScorecardsPage({ entities, scorecards, owners, onOpen }: { entities: Entity[]; scorecards: Scorecard[]; owners: Owner[]; onOpen: (entity: Entity, tab?: string) => void }) {
  const rows = entities.map((entity) => ({ entity, scorecard: scorecards.find((item) => item.entity === entity.name) }));
  const passing = rows.reduce((total, row) => total + (row.scorecard?.checks.filter((check) => check.status === "passing").length ?? 0), 0);
  const checks = rows.reduce((total, row) => total + (row.scorecard?.checks.length ?? 0), 0);
  return <>
    <PageHeading eyebrow="Quality signals" title="Scorecards" subtitle="A practical snapshot of ownership, documentation, and operational readiness." action={<span className="tag green">Demo checks · no CI connection</span>} />
    <div className="stats-row"><StatCard label="Entities reviewed" value={rows.filter((row) => row.scorecard).length} note={`${entities.length} catalog entities`} icon="grid" /><StatCard label="Passing checks" value={passing} note={`of ${checks} total`} icon="check" /><StatCard label="Needs attention" value={rows.reduce((total, row) => total + (row.scorecard?.checks.filter((check) => check.status !== "passing").length ?? 0), 0)} note="Warnings or failures" icon="shield" /><StatCard label="Teams represented" value={owners.length} note="With catalog ownership" icon="activity" /></div>
    <section className="panel"><div className="panel-header"><span className="panel-title">Entity scorecards</span><span className="entity-name">{rows.length} entities</span></div>
      <table className="catalog-table"><thead><tr><th>Entity</th><th>Owner</th><th>Checks</th><th>Health</th><th>Last reviewed</th></tr></thead><tbody>{rows.map(({ entity, scorecard }) => { const total = scorecard?.checks.length ?? 0; const ok = scorecard?.checks.filter((check) => check.status === "passing").length ?? 0; return <tr key={entity.name} onClick={() => onOpen(entity, "Scorecard")}><td><div className="entity-cell"><Glyph entity={entity} /><span><span className="entity-title">{entity.title}</span><span className="entity-name">{entity.name}</span></span></div></td><td><OwnerChip slug={entity.owner} owners={owners} /></td><td>{ok} / {total}</td><td><span className={`tag ${ok === total ? "green" : "amber"}`}>{ok === total ? "Healthy" : "Review"}</span></td><td className="entity-name">{relativeTime(scorecard?.lastReviewed)}</td></tr>; })}</tbody></table>
    </section>
  </>;
}

function TemplatesPage({ templates, onStart }: { templates: Template[]; onStart: (template: Template) => void }) {
  return <>
    <PageHeading eyebrow="Scaffolder" title="Create a component" subtitle="Choose a safe preset to preview metadata and add a local catalog entry." action={<span className="tag amber">Preview only · no code generation</span>} />
    <div className="notice" style={{ marginBottom: 15 }}>Templates are simulated. Previewing and creating a catalog record will not execute steps, run shell commands, write project files, or create external repositories.</div>
    <div className="template-grid">{templates.map((template) => <article key={template.name} className="template-card"><div className="template-art"><Icon name={template.icon} size={17} /></div><h3>{template.title}</h3><p>{template.description}</p><div className="tag-list" style={{ marginBottom: 13 }}>{template.tags.map((tag, index) => <Tag key={tag} index={index}>{tag}</Tag>)}</div><button className="button small" onClick={() => onStart(template)}>Choose template <Icon name="arrow" size={12} /></button></article>)}</div>
  </>;
}

function ActivityPage({ activity }: { activity: Activity[] }) {
  return <>
    <PageHeading eyebrow="Recent changes" title="Activity" subtitle="A timeline of catalog, docs, and API updates in this workspace." />
    <section className="panel"><div className="panel-header"><span className="panel-title">Recent activity</span><span className="entity-name">Last 30 events</span></div><div className="activity-list">{activity.map((item, index) => <div className="activity-item" key={`${item.entity}-${item.action}-${index}`}><span className="activity-bullet"><Icon name={item.category === "docs" ? "docs" : item.category === "api" ? "api" : item.category === "template" ? "template" : "activity"} size={13} /></span><div className="activity-copy"><strong>{item.actor}</strong> {item.action} <span style={{ color: "#d0d1d5" }}>{item.entity}</span><span style={{ display: "block", marginTop: 3, color: "#92969e" }}>{item.detail}</span></div><span className="activity-time">{relativeTime(item.createdAt)}</span></div>)}{!activity.length ? <div className="empty-state"><strong>No activity recorded</strong><span>Catalog changes will appear here.</span></div> : null}</div></section>
  </>;
}

function EntityDialog({ entity, owners, busy, notice, onClose, onSave }: { entity?: Entity; owners: Owner[]; busy: boolean; notice: string; onClose: () => void; onSave: (payload: Record<string, unknown>) => void }) {
  const [name, setName] = useState(entity?.name ?? "");
  const [title, setTitle] = useState(entity?.title ?? "");
  const [kind, setKind] = useState(entity?.kind ?? "Component");
  const [description, setDescription] = useState(entity?.description ?? "");
  const [owner, setOwner] = useState(entity?.owner ?? owners[0]?.slug ?? "");
  const [lifecycle, setLifecycle] = useState<Entity["lifecycle"]>(entity?.lifecycle ?? "experimental");
  const [tags, setTags] = useState(entity?.tags.join(", ") ?? "");
  const [system, setSystem] = useState(entity?.system ?? "northstar-platform");
  const [dependsOn, setDependsOn] = useState(entity?.dependsOn.join(", ") ?? "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({
      ...(entity ? {} : { name: name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") }),
      title, kind, description, owner, lifecycle,
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      system: system.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      dependsOn: dependsOn.split(",").map((dep) => dep.trim().toLowerCase()).filter(Boolean),
      repoUrl: entity?.repoUrl ?? "",
    });
  };
  return <Modal title={entity ? "Edit catalog metadata" : "Register a catalog entity"} onClose={onClose}>
    <form onSubmit={submit}>
      <div className="template-form">
        {!entity ? <div className="field"><label htmlFor="entity-name">Entity name</label><input id="entity-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="my-service" required pattern="[A-Za-z0-9][A-Za-z0-9 -]*" /></div> : null}
        <div className="field"><label htmlFor="entity-title">Display name</label><input id="entity-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="My Service" required /></div>
        <div className="field"><label htmlFor="entity-kind">Kind</label><select id="entity-kind" value={kind} onChange={(event) => setKind(event.target.value as Entity["kind"])}>{["Component", "API", "System", "Resource"].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="field"><label htmlFor="entity-owner">Owner team</label><select id="entity-owner" value={owner} onChange={(event) => setOwner(event.target.value)} required>{owners.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></div>
        <div className="field"><label htmlFor="entity-lifecycle">Lifecycle</label><select id="entity-lifecycle" value={lifecycle} onChange={(event) => setLifecycle(event.target.value as Entity["lifecycle"])}>{["production", "experimental", "deprecated"].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="field full"><label htmlFor="entity-description">Description</label><textarea id="entity-description" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What does this component do?" /></div>
        <div className="field"><label htmlFor="entity-tags">Tags · comma separated</label><input id="entity-tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="typescript, api, critical" /></div>
        <div className="field"><label htmlFor="entity-system">System</label><input id="entity-system" value={system} onChange={(event) => setSystem(event.target.value)} /></div>
        <div className="field full"><label htmlFor="entity-deps">Dependencies · comma-separated catalog names</label><input id="entity-deps" value={dependsOn} onChange={(event) => setDependsOn(event.target.value)} placeholder="identity-service, event-router" /></div>
      </div>
      <Notice message={notice} />
      <div className="modal-foot" style={{ margin: "0 -16px -16px" }}><button className="button" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit" disabled={busy || !title.trim() || (!entity && !name.trim())}>{busy ? "Saving…" : entity ? "Save changes" : "Register entity"}</button></div>
    </form>
  </Modal>;
}

function TemplateDialog(props: {
  template?: Template;
  owners: Owner[];
  values: { name: string; title: string; owner: string; description: string; tags: string };
  setValues: (value: { name: string; title: string; owner: string; description: string; tags: string }) => void;
  preview: { files: { path: string; preview: string }[]; warning: string; catalogEntry: Entity } | null;
  notice: string;
  busy: boolean;
  onPreview: () => void;
  onCreate: () => void;
  onClose: () => void;
}) {
  const { template, owners, values, setValues, preview, notice, busy, onPreview, onCreate, onClose } = props;
  const update = (key: keyof typeof values, value: string) => setValues({ ...values, [key]: value });
  return <Modal title={preview ? "Template preview" : `Configure ${template?.title ?? "template"}`} wide onClose={onClose}>
    {preview ? <>
      <div className="notice">{preview.warning}</div>
      <div className="panel" style={{ marginBottom: 13 }}><div className="panel-header"><span className="panel-title">Catalog entity preview</span><span className="tag amber">Simulation</span></div><div className="panel-body"><div className="properties"><div><div className="property-label">Name</div><div className="property-value">{preview.catalogEntry.name}</div></div><div><div className="property-label">Owner</div><div className="property-value">{owners.find((item) => item.slug === preview.catalogEntry.owner)?.name ?? preview.catalogEntry.owner}</div></div><div><div className="property-label">Lifecycle</div><div className="property-value">experimental</div></div><div><div className="property-label">Repository</div><div className="property-value">Not created</div></div></div></div></div>
      <div className="eyebrow" style={{ marginBottom: 7 }}>Illustrative files · not written</div>
      {preview.files.map((file) => <div key={file.path} style={{ marginBottom: 10 }}><div className="entity-name" style={{ marginBottom: 4 }}>{file.path}</div><pre className="code-block">{file.preview}</pre></div>)}
      <div className="modal-foot"><button className="button" onClick={() => update("name", values.name)}>Keep preview</button><button className="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy} onClick={onCreate}>{busy ? "Creating…" : "Create local catalog entry"}</button></div>
    </> : <>
      <p className="page-subtitle" style={{ margin: "0 0 14px" }}>{template?.description} Preview only: no files, repos, or shell commands.</p>
      <div className="template-form">
        <div className="field"><label htmlFor="template-name">Component name</label><input id="template-name" value={values.name} onChange={(event) => update("name", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="inventory-worker" /></div>
        <div className="field"><label htmlFor="template-title">Display title</label><input id="template-title" value={values.title} onChange={(event) => update("title", event.target.value)} placeholder="Inventory Worker" /></div>
        <div className="field"><label htmlFor="template-owner">Owner team</label><select id="template-owner" value={values.owner} onChange={(event) => update("owner", event.target.value)}>{owners.map((owner) => <option key={owner.slug} value={owner.slug}>{owner.name}</option>)}</select></div>
        <div className="field"><label htmlFor="template-tags">Tags · comma separated</label><input id="template-tags" value={values.tags} onChange={(event) => update("tags", event.target.value)} /></div>
        <div className="field full"><label htmlFor="template-description">Description</label><textarea id="template-description" rows={3} value={values.description} onChange={(event) => update("description", event.target.value)} placeholder="What will this component do?" /></div>
      </div>
      <Notice message={notice} />
      <div className="modal-foot"><button className="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy || !values.name.trim() || !values.title.trim()} onClick={onPreview}>{busy ? "Preparing…" : "Preview scaffold"}</button></div>
    </>}
  </Modal>;
}

function SearchDialog({ query, setQuery, entities, onClose, onOpen, onSection }: { query: string; setQuery: (value: string) => void; entities: Entity[]; onClose: () => void; onOpen: (entity: Entity) => void; onSection: (section: Section) => void }) {
  const results = entities.filter((entity) => `${entity.title} ${entity.name} ${entity.description} ${entity.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8);
  const sections: Section[] = ["Catalog", "Dependency graph", "APIs", "TechDocs", "Scorecards", "Templates", "Activity"];
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.currentTarget === event.target) onClose(); }}><div className="modal" role="dialog" aria-modal="true" aria-label="Search the developer portal"><div className="modal-body">
    <div className="search-modal-input"><Icon name="search" /><input autoFocus aria-label="Search portal" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services, APIs, docs…" /><kbd>ESC</kbd></div>
    {query ? <div className="search-results">{results.map((entity) => <button className="search-result" key={entity.name} onClick={() => onOpen(entity)}><Glyph entity={entity} /><span style={{ flex: 1 }}>{entity.title}<small>{entity.kind} · {entity.name}</small></span><Icon name="arrow" size={13} /></button>)}{!results.length ? <div className="empty-state" style={{ padding: 20 }}>No catalog results for “{query}”.</div> : null}</div> : <><p className="eyebrow">Quick navigation</p><div className="search-results">{sections.map((section) => <button key={section} className="search-result" onClick={() => onSection(section)}><span className="entity-glyph"><Icon name={section === "Dependency graph" ? "graph" : section === "APIs" ? "api" : section === "TechDocs" ? "docs" : section === "Templates" ? "template" : section === "Activity" ? "activity" : section === "Scorecards" ? "shield" : "grid"} size={14} /></span><span style={{ flex: 1 }}>{section}<small>Navigate to {section.toLowerCase()}</small></span><Icon name="arrow" size={13} /></button>)}</div></>}
  </div></div></div>;
}

function Modal({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" size={15} /></button></div><div className="modal-body">{children}</div></div></div>;
}

function Notice({ message }: { message: string }) {
  return message ? <div className="notice error" role="alert" style={{ marginTop: 12 }}>{message}</div> : null;
}

export default Portal;
