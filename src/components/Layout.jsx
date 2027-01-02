import { useLocation } from "react-router-dom";
import { Mail, Phone } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { FaLinkedin } from "react-icons/fa6";
import Header from "./Header";
import { homeNavItems } from "../data/homeNavItems";
import { legalPages } from "../data/legalPages";

function Layout({ children }) {
    const currentPath = useLocation().pathname.replace(/\/$/, "") || "/";
    return (
        <div className="flex min-h-screen flex-col bg-[#F2EFE9] text-[#1C1C1C]">
            <Header />
            <main className="flex-1 bg-[#F2EFE9] pt-14">{children}</main>
            <footer className="mt-auto px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-12 md:px-6 md:pb-8">
                <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
                    <section className="flex min-h-[180px] flex-col justify-between rounded-[6px] bg-[#1C1C1C] p-6 text-[#F2EFE9] sm:col-span-2 lg:col-span-6">
                        <div>
                            <div className="flex items-center gap-3">
                                <a href="https://tecnofusion.dev" target="_blank" rel="noopener" aria-label="Hecho por TecnoFusion" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
                                    <img src="/tecnofusion-mark.svg" alt="TecnoFusion" width="40" height="40" loading="lazy" />
                                </a>
                                <h2 className="text-3xl font-semibold leading-[0.94] tracking-[-0.04em] md:text-4xl">tecnofusion.dev</h2>
                            </div>
                            <p className="mt-4 max-w-[48ch] text-sm text-[#F2EFE9]/80">Sistemas distribuidos, ingeniería Full-Stack, IA aplicada y productos SaaS propios en producción.</p>
                        </div>
                        <p className="mt-6 text-xs text-[#F2EFE9]/65">© {new Date().getFullYear()} tecnofusion.dev. Todos los derechos reservados.{' '}
                            <span aria-label="Versión del sitio">v{__TF_BUILD_VERSION__.version}{__TF_BUILD_VERSION__.sha && ` · ${__TF_BUILD_VERSION__.sha}`}</span>
                        </p>
                    </section>
                    <section className="rounded-[6px] bg-[var(--tf-tile)] p-6 lg:col-span-3">
                        <h3 className="text-xs font-medium">Navegación</h3>
                        <nav aria-label="Navegación del pie" className="mt-3 flex flex-col items-start">
                            {homeNavItems.map(({ href, label }) => (
                                <a key={href} className="inline-flex min-h-11 min-w-11 items-center md:min-h-10 hover:underline" href={href}>{label}</a>
                            ))}
                        </nav>
                        <nav aria-label="Información legal" className="mt-2 flex flex-col items-start border-t border-[var(--tf-charcoal)]/15 pt-2">
                            {Object.values(legalPages).map(({ path, title }) => (
                                <a key={path} className="inline-flex min-h-11 min-w-11 items-center md:min-h-10 hover:underline aria-[current=page]:underline" href={path} aria-current={currentPath === path ? "page" : undefined}>{title}</a>
                            ))}
                        </nav>
                    </section>
                    <section className="flex flex-col justify-between rounded-[6px] bg-[#8FA68E] p-6 lg:col-span-3"><div><h3 className="text-xs font-medium">Coordenadas</h3><p className="mt-5">Buenos Aires, Argentina</p><a className="mt-2 flex min-h-11 items-center gap-2 md:min-h-0" href="mailto:tecnofusion.it@gmail.com"><Mail size={16} aria-hidden="true" />tecnofusion.it@gmail.com</a><a className="mt-2 flex min-h-11 items-center gap-2 md:min-h-0" href="tel:+5491132516970"><Phone size={16} aria-hidden="true" />+54 9 11 3251-6970</a></div><div className="mt-5 flex gap-4 text-sm"><a className="inline-flex min-h-11 min-w-11 items-center gap-2 md:min-h-0 md:min-w-0" href="https://github.com/tecnofusion" target="_blank" rel="noreferrer"><SiGithub aria-hidden="true" />GitHub</a><a className="inline-flex min-h-11 min-w-11 items-center gap-2 md:min-h-0 md:min-w-0" href="https://www.linkedin.com/company/tecnofusion/" target="_blank" rel="noreferrer"><FaLinkedin aria-hidden="true" />LinkedIn</a></div></section>
                </div>
            </footer>
        </div>
    );
}

export default Layout;
