import { Component, lazy, Suspense, useState, useMemo, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { toast } from "react-toastify";
import LoadingSpinner from "./common/LoadingSpinner";
import { logRequestFailure } from "../services/logger";

import { mapPublicProjects } from "../services/publicProjects";
import snapshot from "../data/projects.json";


import TechIcon from "./common/TechIcon";
import { buildCategoryFilters, filterByCategory, normalizeTechList } from "../data/techCatalog";
import ProjectImage from "./common/ProjectImage";
import LoadingSkeleton from "./ui/LoadingSkeleton";

const ReadmeModal = lazy(() => import("./modals/ReadmeModal"));
const ProjectDetailsModal = lazy(() => import("./modals/ProjectDetailsModal"));

const projects = mapPublicProjects(snapshot);
const mobileQuery = () => window.matchMedia("(max-width: 767px)");
const subscribeMobile = (onChange) => {
  const query = mobileQuery();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
// Nueve posiciones (7+5, 4+4+4, 5+7, 6+6): cada tanda de escritorio completa sus filas.
const SPAN_CLASSES = [7, 5, 4, 4, 4, 5, 7, 6, 6].map((span) => ({ 4: 'md:col-span-4', 5: 'md:col-span-5', 6: 'md:col-span-6', 7: 'md:col-span-7' })[span]);

function Projects({ title, id, children }) {
  const [selectedCategory, setSelectedCategory] = useState("todas");
  const [batches, setBatches] = useState(1);
  const gridRef = useRef(null);
  const isMobile = useSyncExternalStore(subscribeMobile, () => mobileQuery().matches);
  const categories = useMemo(() => buildCategoryFilters(projects), []);
  const filteredProjects = useMemo(() => filterByCategory(projects, selectedCategory), [selectedCategory]);
  const visibleProjects = filteredProjects.slice(0, batches * (isMobile ? 6 : 9));

  const showMore = () => {
    const firstNew = visibleProjects.length;
    flushSync(() => setBatches(batches + 1));
    gridRef.current.children[firstNew].querySelector("h3").focus();
  };

  const selectCategory = (category) => {
    setBatches(1);
    setSelectedCategory(category);
  };

  const [selectedReadme, setSelectedReadme] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const handleOpenReadme = (url, title) => {
    setSelectedProject(null);
    setSelectedReadme({ url, title });
  };

  const handleCloseReadmeModal = () => setSelectedReadme(null);
  const handleCloseDetails = () => setSelectedProject(null);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="bg-[#F2EFE9] text-[#1C1C1C] py-14 px-4 md:px-6"
    >
      <div className="max-w-[1400px] mx-auto w-full">
        <h1 id={`${id}-title`} className="text-[clamp(2rem,3.6vw,3.25rem)] font-semibold tracking-[-0.04em] leading-[0.95] text-[#1C1C1C]">
          Sistemas y proyectos en producción
        </h1>
        <p className="mt-3 mb-6 text-sm text-[#45433E]">{title || "Sistemas y productos desarrollados para operar."}</p>
        <div role="group" aria-label="Filtrar proyectos por categoría" className="mb-8 -mx-4 pl-4 pr-10 md:mx-0 md:px-0 overflow-x-auto snap-x snap-proximity md:overflow-visible border-b border-[#1C1C1C]/15 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] md:[mask-image:none]">
          <div className="flex gap-6 min-w-max md:min-w-0 md:flex-wrap md:gap-x-8 md:gap-y-0">
            {[{ id: "todas", label: "Todas", count: projects.length }, ...categories].map((c) => {
              const active = selectedCategory === c.id;
              return (
                <button key={c.id} type="button" aria-pressed={active} onClick={() => selectCategory(c.id)} className={`relative -mb-px snap-start inline-flex items-center gap-2 whitespace-nowrap border-b-2 min-h-11 py-3 font-mono text-xs uppercase tracking-[0.14em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1C1C] ${active ? "border-[#1C1C1C] text-[#1C1C1C]" : "border-transparent text-[#57554F] hover:text-[#1C1C1C]"}`}>
                  {c.featured && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#8FA68E]" />}
                  {c.label}
                  <span className="text-[#57554F]">{String(c.count).padStart(2, "0")}</span>
                  {c.featured && <span className="sr-only"> (especialidad)</span>}
                </button>
              );
            })}
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="text-center py-16 bg-[#DFDCD2] rounded-[6px] border border-[#1C1C1C]/15">
            <p className="text-[#1C1C1C] text-lg font-medium">No hay proyectos disponibles</p>
            <p className="text-[#57554F] mt-1 text-sm">Los proyectos aparecerán aquí cuando los agregues desde el panel de administración.</p>
          </div>
        ) : (
          <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            {children ||
              visibleProjects.map((p, index) => (
                <div key={p.id || p.title || index} className={SPAN_CLASSES[index % SPAN_CLASSES.length]}>
                  <ProjectCard 
                    {...p} 
                    onOpenReadme={handleOpenReadme}
                    onOpenDetails={() => setSelectedProject(p)}
                  />
                </div>
              ))}
          </div>
        )}

        {!children && filteredProjects.length > 0 && (
          <div className="mt-6 flex flex-col items-center gap-3">
            <p role="status" className="text-sm text-[#57554F]">Se muestran {visibleProjects.length} de {filteredProjects.length} proyectos</p>
            {visibleProjects.length < filteredProjects.length && (
              <button type="button" onClick={showMore} className="min-h-11 rounded-[6px] bg-[#1C1C1C] px-5 text-sm font-medium text-[#F2EFE9] transition-colors hover:bg-[#333333]">Ver más proyectos</button>
            )}
          </div>
        )}
      </div>

      {(selectedReadme || selectedProject) && (
        <ModalLoadBoundary onError={() => {
          handleCloseReadmeModal();
          handleCloseDetails();
        }}>
          <Suspense fallback={
            <LoadingSkeleton label="Abriendo proyecto" rows={1} className="fixed bottom-4 right-4 z-50 w-48 bg-[#F2EFE9] p-3" />
          }>
            {selectedReadme ? (
              <ReadmeModal isOpen onClose={handleCloseReadmeModal}
                readmeUrl={selectedReadme.url} projectTitle={selectedReadme.title} />
            ) : (
              <ProjectDetailsModal isOpen onClose={handleCloseDetails}
                project={selectedProject} onOpenReadme={handleOpenReadme} />
            )}
          </Suspense>
        </ModalLoadBoundary>
      )}
    </section>
  );
}

class ModalLoadBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    logRequestFailure("Catálogo: abrir proyecto", error);
    toast.error("No se pudo abrir. Actualizá la página y volvé a intentar.");
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ProjectCard({ title, description, image, githubLink, previewLink, technologies, status, readmeUrl, onOpenReadme, onOpenDetails }) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const techArray = normalizeTechList(technologies);
  return (
    <article onClick={onOpenDetails} className="group bg-[#FFFFFF] border border-[#1C1C1C]/15 rounded-[6px] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#1C1C1C] h-full cursor-pointer">
      <div className="project-window relative overflow-hidden h-52 md:h-60 bg-[#DFDCD2]">
        {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center bg-[#DFDCD2]"><LoadingSpinner /></div>}
        <ProjectImage src={image} sizes="(min-width: 1400px) 800px, (min-width: 768px) 58vw, 100vw" alt={title} loading="lazy" onLoad={() => setImageLoaded(true)} className="w-full h-full object-cover object-top block" />
      </div>
      <div className="px-5 py-2.5 bg-[#DFDCD2] text-xs text-[#1C1C1C] flex items-center justify-between border-y border-[#1C1C1C]/12">
        <span className="inline-flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${ (status || "Producción") === "Producción" ? "bg-[#8FA68E]" : "bg-[#D95D39]"}`} />{status || "Producción"}</span>
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#57554F]">{techArray.length} tec.</span>
      </div>
      <div className="p-5 text-left flex-1 flex flex-col justify-between bg-[#FFFFFF]">
        <h3 tabIndex={-1} className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1C1C] text-xl font-semibold tracking-[-0.03em] leading-snug text-[#1C1C1C] mb-2">{title}</h3>
        <p className="text-sm text-[#45433E] leading-relaxed mb-4 flex-1 line-clamp-3">{description}</p>
        {techArray.length > 0 && <ul className="mb-4 flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-xs tracking-[0.04em] text-[#57554F]">{techArray.slice(0, 4).map((tech) => <li key={tech} className="inline-flex items-center gap-1.5"><TechIcon name={tech} size={14} />{tech}</li>)}{techArray.length > 4 && <li>+{techArray.length - 4}</li>}</ul>}
        <div className="flex flex-wrap gap-2 mt-auto" onClick={(e) => e.stopPropagation()}>
          <button onClick={onOpenDetails} className="bg-[#DFDCD2] hover:bg-[#1C1C1C] hover:text-[#F2EFE9] text-[#1C1C1C] rounded-[6px] inline-flex min-h-11 items-center justify-center md:min-h-0 px-3.5 py-2 text-xs font-medium transition-colors">Ver ficha</button>
          {previewLink && <a href={previewLink} target="_blank" rel="noopener noreferrer" className="bg-[#1C1C1C] text-[#F2EFE9] hover:bg-[#333333] rounded-[6px] inline-flex min-h-11 items-center justify-center md:min-h-0 px-3.5 py-2 text-xs font-medium">Demo</a>}
          {githubLink && <a href={githubLink} target="_blank" rel="noopener noreferrer" className="bg-[#F2EFE9] border border-[#1C1C1C]/20 hover:border-[#1C1C1C] text-[#1C1C1C] rounded-[6px] inline-flex min-h-11 items-center justify-center md:min-h-0 px-3.5 py-2 text-xs font-medium">Código</a>}
          {readmeUrl && <button onClick={() => onOpenReadme(readmeUrl, title)} className="bg-[#F2EFE9] border border-[#1C1C1C]/20 hover:border-[#1C1C1C] text-[#1C1C1C] rounded-[6px] inline-flex min-h-11 items-center justify-center md:min-h-0 px-3.5 py-2 text-xs font-medium">Docs</button>}
        </div>
      </div>
    </article>
  );
}

export default Projects;
