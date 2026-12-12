import { ArrowRight, BookOpenText, FileAudio, FileText, GitBranch, Library, LoaderCircle, RefreshCw, Sparkles, Upload, WandSparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPlatformProject, importTxtSource } from "./api";
import { ProjectWorkflowPanel } from "./ProjectWorkflowPanel";
import { WorkflowProjectExperience } from "./WorkflowProjectExperience";
import { WorkflowLayoutExperience } from "./WorkflowLayoutExperience";
import type { ExperienceVariant } from "./WorkflowProjectExperience";
import type { PlatformProject, PlatformProjectType, SourceSummary } from "./types";

interface PlatformHomeProps {
  projects: PlatformProject[];
  loading: boolean;
  onRefresh: () => void;
  onOpenProject: (project: PlatformProject) => void;
  onProjectCreated: (project: PlatformProject) => void;
  onNovelImported: (source: SourceSummary) => void;
  onOpenCatalog: () => void;
  onOpenShortText: () => void;
  onOpenWorkflowStudio: (projectId?: string) => void;
}

const typeLabels: Record<PlatformProjectType, string> = {
  short_text: "短文本",
  novel: "小说",
  script: "剧本/对白",
  subtitle: "字幕",
  document: "普通文档",
};

function readExperience(): { variant: ExperienceVariant; projectId: string | null } | null {
  const match = window.location.hash.match(/^#workflow-ui\/(standard|layout)(?:\/([^/]*))?$/);
  if (!match) return null;
  try { return { variant: match[1] as ExperienceVariant, projectId: match[2] ? decodeURIComponent(match[2]) : null }; } catch { return null; }
}

const typeIcons: Record<PlatformProjectType, typeof FileText> = {
  short_text: WandSparkles,
  novel: BookOpenText,
  script: FileAudio,
  subtitle: FileText,
  document: FileText,
};

function formatLength(length: number): string {
  return length >= 10_000 ? `${(length / 10_000).toFixed(1)} 万字` : `${length.toLocaleString()} 字`;
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function PlatformHome({ projects, loading, onRefresh, onOpenProject, onProjectCreated, onNovelImported, onOpenCatalog, onOpenShortText, onOpenWorkflowStudio }: PlatformHomeProps) {
  const [name, setName] = useState("");
  const [contentType, setContentType] = useState<PlatformProjectType>("novel");
  const [text, setText] = useState("");
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [workflowProjectId, setWorkflowProjectId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");
  const [experience, setExperience] = useState(readExperience);
  useEffect(() => {
    const update = () => setExperience(readExperience());
    window.addEventListener("popstate", update);
    window.addEventListener("hashchange", update);
    return () => { window.removeEventListener("popstate", update); window.removeEventListener("hashchange", update); };
  }, []);
  function openExperience(variant: ExperienceVariant, projectId: string | null = null) {
    window.history.pushState(null, "", `#workflow-ui/${variant}/${projectId ? encodeURIComponent(projectId) : ""}`);
    setExperience({ variant, projectId });
  }
  function closeExperience() {
    window.history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
    setExperience(null);
  }

  useEffect(() => {
    setWorkflowProjectId((current) => current && projects.some((project) => project.project_id === current) ? current : null);
  }, [projects]);

  function selectSourceFile(file: File): void {
    if (!/\.txt$/i.test(file.name) || !file.size || file.size > 32 * 1024 * 1024) {
      setMessage("请选择非空且不超过 32 MB 的 TXT 文件");
      return;
    }
    setSourceFile(file);
    setName((current) => current.trim() ? current : file.name.slice(0, -4).trim().slice(0, 120));
    setMessage("");
  }

  async function createProject(): Promise<void> {
    const projectName = name.trim();
    if (!projectName || (!sourceFile && !text.trim())) {
      setMessage("请填写项目名称和文本内容");
      return;
    }
    setCreating(true);
    setMessage("");
    try {
      if (contentType === "novel") {
        const file = sourceFile ?? new File([text], "source.txt", { type: "text/plain" });
        const source = await importTxtSource(file, projectName);
        onNovelImported(source);
      } else {
        let content = text.trim();
        if (sourceFile) {
          const bytes = await sourceFile.arrayBuffer();
          try {
            content = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
          } catch {
            try {
              content = new TextDecoder("gb18030", { fatal: true }).decode(bytes).trim();
            } catch {
              throw new Error("无法读取 TXT，请使用 UTF-8 或 GB18030 编码");
            }
          }
        }
        if (!content) throw new Error("文本内容为空");
        if (Array.from(content).length > 200_000) throw new Error("此内容类型最多支持 20 万字");
        const project = await createPlatformProject(projectName, contentType, content);
        onProjectCreated(project);
        onOpenProject(project);
      }
      setName("");
      setText("");
      setSourceFile(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "项目创建失败");
    } finally {
      setCreating(false);
    }
  }

  if (experience) {
    const Experience = experience.variant === "layout" ? WorkflowLayoutExperience : WorkflowProjectExperience;
    return <Experience key={`${experience.variant}:${experience.projectId ?? "select"}`} projects={projects} initialProjectId={experience.projectId} onProjectCreated={onProjectCreated} onProjectChange={(projectId) => openExperience(experience.variant, projectId)} onBack={closeExperience} onOpenEditor={onOpenWorkflowStudio} />;
  }

  return (
    <section className="platform-home">
      <header className="platform-hero">
        <div><span className="eyebrow">VOICE PLATFORM</span><h1>音声生产平台</h1><p>从短文本即时试听，到长篇小说连续生产。先复用已有声音，缺少时再生成。</p></div>
        <div className="platform-hero-actions"><button className="secondary-button" onClick={() => onOpenWorkflowStudio()}><GitBranch size={14} />工作流编排</button><button className="secondary-button" onClick={onOpenCatalog}><Library size={14} />基础音色库</button><button className="secondary-button" onClick={onRefresh} disabled={loading}><RefreshCw size={14} className={loading ? "spin" : ""} />刷新项目</button></div>
      </header>

      <div className="platform-home-grid">
        <section className="platform-create-card">
          <div className="platform-card-heading"><div><span className="eyebrow">NEW VOICE PROJECT</span><h2>新建音声项目</h2></div><button className="text-button platform-short-text-link" onClick={onOpenShortText}><WandSparkles size={13} />短文本配置</button></div>
          <label><span>项目名称</span><input value={name} maxLength={120} placeholder="例如：第三章 · 对话试听" onChange={(event) => setName(event.target.value)} /></label>
          <label><span>内容类型</span><select value={contentType} onChange={(event) => setContentType(event.target.value as PlatformProjectType)}>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="platform-source-file">
            <input ref={fileInput} className="hidden-file-input" type="file" accept=".txt,text/plain" aria-label="选择 TXT 文件" tabIndex={-1} onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) selectSourceFile(file);
            }} />
            <button type="button" className="secondary-button" disabled={creating} onClick={() => fileInput.current?.click()}><Upload size={14} />导入 TXT</button>
            {sourceFile && <><span title={sourceFile.name}>{sourceFile.name}</span><button type="button" className="text-button" disabled={creating} onClick={() => { setSourceFile(null); setMessage(""); }}>移除文件</button></>}
          </div>
          {!sourceFile && <label className="platform-textarea-label"><span>输入文本</span><textarea value={text} rows={8} placeholder="粘贴或输入原文" onChange={(event) => setText(event.target.value)} /></label>}
          <footer><small>{sourceFile ? `${sourceFile.size.toLocaleString()} 字节` : `${text.length.toLocaleString()} 字`}</small><button className="primary-button" onClick={() => void createProject()} disabled={creating}>{creating ? <LoaderCircle size={14} className="spin" /> : <Sparkles size={14} />}{sourceFile ? "创建并导入" : "创建项目"}</button></footer>
          {message && <p className="platform-feedback" role="status">{message}</p>}
        </section>

        <section className="platform-projects-card">
          <div className="platform-card-heading"><div><span className="eyebrow">PROJECTS</span><h2>项目工作台</h2></div><strong>{projects.length}</strong></div>
          {projects.length ? <div className="platform-project-list">{projects.map((project) => {
            const Icon = typeIcons[project.content_type];
            const openLabel = project.content_type === "novel" ? "进入小说工作台" : "进入项目工作台";
            return <article className="platform-project-card" key={project.project_id}>
              <div className="platform-project-icon"><Icon size={17} /></div><div className="platform-project-copy"><strong>{project.name}</strong><span>{typeLabels[project.content_type]} · {formatLength(project.source_text_length)} · {formatTime(project.updated_at)}</span></div>
              <div className="platform-project-actions"><button className="icon-button" title={openLabel} aria-label={openLabel} onClick={() => onOpenProject(project)}><ArrowRight size={15} /></button><button className="secondary-button platform-workflow-button" onClick={() => setWorkflowProjectId((current) => current === project.project_id ? null : project.project_id)}><GitBranch size={13} />工作流</button></div>
            </article>;
          })}</div> : <div className="platform-empty"><WandSparkles size={24} /><strong>还没有音声项目</strong><span>从左侧输入一段文本，或导入小说进入长篇流程。</span></div>}
        </section>
      </div>

      {workflowProjectId && projects.find((project) => project.project_id === workflowProjectId) && <ProjectWorkflowPanel key={workflowProjectId} project={projects.find((project) => project.project_id === workflowProjectId)!} onOpenEditor={onOpenWorkflowStudio} />}

    </section>
  );
}
