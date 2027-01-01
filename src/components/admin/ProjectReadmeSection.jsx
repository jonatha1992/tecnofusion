import { useState } from "react";
import { toast } from "react-toastify";
import { assertReadmeFileSize, assertReadmeTextSize } from "../../services/readmeLimits";

export default function ProjectReadmeSection({
  githubLink, loading, importMethod, setImportMethod,
  readmeFile, setReadmeFile, readmeText, setReadmeText, handleAnalyze,
}) {
  const [isReadmeOpen, setIsReadmeOpen] = useState(false);

  return (
    <div className="mb-6 bg-white/5 border border-[#E68369]/30 rounded-lg overflow-hidden transition-all duration-300">
      <button
        type="button"
        onClick={() => setIsReadmeOpen(!isReadmeOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
        aria-expanded={isReadmeOpen}
      >
        <h3 className="text-sm font-bold text-[#E68369] flex items-center gap-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Importar desde README / Analizar con IA
        </h3>
        <svg
          className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isReadmeOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div className={`transition-[max-height,opacity] duration-300 ease-in-out ${isReadmeOpen ? 'max-h-[600px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 overflow-hidden'}`}>

        {/* Tabs */}
        <div className="flex border-b border-white/10 mb-4">
          <button
            type="button"
            onClick={() => setImportMethod('file')}
            className={`px-4 py-2 text-xs font-semibold focus:outline-hidden transition-colors ${importMethod === 'file'
              ? 'text-[#E68369] border-b-2 border-[#E68369]'
              : 'text-gray-400 hover:text-white'
              }`}
          >
            Subir Archivo / Pegar
          </button>
          <button
            type="button"
            onClick={() => setImportMethod('github')}
            className={`px-4 py-2 text-xs font-semibold focus:outline-hidden transition-colors ${importMethod === 'github'
              ? 'text-[#E68369] border-b-2 border-[#E68369]'
              : 'text-gray-400 hover:text-white'
              }`}
          >
            Desde GitHub (Automático)
          </button>
        </div>

        {importMethod === 'file' ? (
          <>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-300 mb-2">
                Opción 1: Subir archivo (README.md)
              </label>
              <input
                type="file"
                accept=".md,.txt"
                onChange={(e) => {
                  const file = e.target.files[0];
                  try {
                    if (file) assertReadmeFileSize(file);
                    setReadmeFile(file ?? null);
                  } catch (err) {
                    e.target.value = '';
                    setReadmeFile(null);
                    toast.error(err.message);
                  }
                }}
                className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#E68369]/10 file:text-[#E68369] hover:file:bg-[#E68369]/20"
              />
              {readmeFile && (
                <div className="mt-2 flex items-center justify-between bg-white/5 px-2 py-1 rounded-sm">
                  <span className="text-xs text-[#E68369]">{readmeFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setReadmeFile(null)}
                    className="text-red-400 hover:text-red-300 text-xs"
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-300 mb-2">
                Opción 2: Pegar texto
              </label>
              <textarea
                placeholder="Pega aquí el contenido del README..."
                value={readmeText}
                onChange={(e) => {
                  const text = e.target.value;
                  try {
                    assertReadmeTextSize(text);
                    setReadmeText(text);
                  } catch (err) {
                    toast.error(err.message);
                  }
                }}
                className="w-full px-3 py-2 text-sm text-gray-200 bg-[#131842]/50 border border-white/10 rounded-md focus:outline-hidden focus:ring-1 focus:ring-[#E68369] resize-none"
              />
            </div>
          </>
        ) : (
          <div className="mb-4">
            <p className="text-xs text-gray-300 mb-2">
              Usaremos el enlace de GitHub del formulario para buscar el README automáticamente.
            </p>
            <div className="bg-[#131842]/50 p-3 rounded-sm border border-white/10 text-xs text-gray-400 italic">
              {githubLink
                ? `Repo detectado: ${githubLink}`
                : "Primero ingresa el enlace de GitHub arriba"}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading || (importMethod === 'github' && !githubLink)}
          className="w-full py-2 text-xs font-bold text-[#1C1C1C] bg-[#E68369] hover:bg-[#d67359] rounded-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Analizando...
            </>
          ) : (
            "Analizar con Gemini"
          )}
        </button>
      </div>
    </div>
  );
}
