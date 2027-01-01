import { useEffect, useRef, useState } from "react";
import { askCustomerAssistant } from "../services/customerAssistantService";

const STORAGE_KEY = "tecnofusion-customer-assistant-v1";
const INITIAL_MESSAGE = {
  role: "assistant",
  content: "Soy Navi. ¿Qué necesitas construir?.",
};

function CustomerAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setMessages(parsed.messages || []);
        setName(parsed.name || "");
        setEmail(parsed.email || "");
        setAppointmentDate(parsed.appointmentDate || null);
        return;
      } catch (e) {
        console.error("No se pudo cargar el historial del asistente cliente", e);
      }
    }
    setMessages([INITIAL_MESSAGE]);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ messages, name, email, appointmentDate }));
    if (messagesEndRef.current) messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, name, email, appointmentDate]);

  const extractContactInfo = (text, lastBotMsg = "") => {
    const updates = {};

    // Extraer Email
    const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch && !email) updates.email = emailMatch[0];



    // Extraer Nombre: frase explícita O respuesta directa cuando Navi preguntó por el nombre
    if (!name) {
      const nameMatch = text.match(/(?:me llamo|soy|mi nombre es)\s+([a-zA-ZáéíóúÁÉÍÓÚñÑ]+)/i);
      if (nameMatch) {
        updates.name = nameMatch[1].trim();
      } else if (
        lastBotMsg.toLowerCase().includes("nombre") &&
        /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,40}$/.test(text.trim())
      ) {
        updates.name = text.trim();
      }
    }

    // Aplicar actualizaciones al estado
    if (updates.name) setName(updates.name);
    if (updates.email) setEmail(updates.email);

    return updates;
  };



  const handleSend = async (customText) => {
    if (loading) return;
    const text = (customText ?? input).trim();
    if (!text) return;

    const userMessage = { role: "user", content: text };
    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    // Extraer info de contacto y obtener valores frescos (evita stale closure)
    const lastBotMsg = messages.filter((m) => m.role === "assistant").pop()?.content || "";
    const extracted = extractContactInfo(text, lastBotMsg);
    const freshName = extracted.name || name;
    const freshEmail = extracted.email || email;

    try {
      const reply = await askCustomerAssistant(nextMessages, { name: freshName, email: freshEmail, appointmentDate: appointmentDate || "No definida" });
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);

      // Si la respuesta indica éxito final, disparamos el guardado a Google Sheets
      if (reply.toLowerCase().includes("guardados") || reply.toLowerCase().includes("registrada")) {
        const { sendToGoogleSheets } = await import("../services/googleSheetsService");
        sendToGoogleSheets({
          name: freshName,
          email: freshEmail,
          message: text,
          appointmentDate: appointmentDate || "Ver chat",
          source: "Navi AI"
        });
      }
    } catch (err) {
      setError(err.message || "No pudimos responder ahora. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setError("");
    setName("");
    setEmail("");
    setAppointmentDate(null);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ 
      messages: [INITIAL_MESSAGE], 
      name: "", 
      email: "", 
      appointmentDate: null 
    }));
  };

  const renderMessage = (msg, idx) => {
    const isUser = msg.role === "user";
    return (
      <div key={`${msg.role}-${idx}`} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
        <div
          className={`max-w-[85%] rounded-[6px] px-3 py-2 text-xs leading-relaxed ${isUser
            ? "bg-[#1C1C1C] text-[#F2EFE9]"
            : "bg-[#DFDCD2] text-[#1C1C1C]"
            }`}
        >
          <p className="whitespace-pre-wrap">{msg.content}</p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40">
      {isOpen ? (
        <div className="w-[360px] max-w-[calc(100vw-1.5rem)] bg-[#F2EFE9] text-[#1C1C1C] border border-[#1C1C1C]/15 rounded-[6px] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#DFDCD2] border-b border-[#1C1C1C]/12">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#57554F]">tecnofusion.dev · Asesor</p>
              <h3 className="text-sm font-bold text-[#1C1C1C]">Navi</h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleReset}
                className="min-h-11 min-w-11 p-2 text-[#57554F] hover:text-[#1C1C1C] bg-transparent hover:bg-[#1C1C1C]/10 rounded-[6px] transition text-lg leading-none"
                aria-label="Reiniciar chat"
                title="Reiniciar chat"
              >
                ↺
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="flex min-h-11 min-w-11 items-center justify-center p-2 text-[#57554F] hover:text-[#1C1C1C] hover:bg-[#1C1C1C]/10 rounded-[6px] transition"
                aria-label="Cerrar asistente"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div className="px-4 py-3 h-80 overflow-y-auto space-y-2 bg-[#F2EFE9]">
            {messages.map((msg, idx) => renderMessage(msg, idx))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-[#57554F] bg-[#DFDCD2] border border-[#1C1C1C]/12 rounded-[6px]">
                  <span className="inline-flex h-2 w-2 bg-[#8FA68E] rounded-full animate-ping" />
                  Escribiendo...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="px-4 py-2 text-xs text-[#A63F22] bg-[#D95D39]/10 border-t border-[#D95D39]/30">
              {error}
            </div>
          )}

          <div className="p-3 bg-[#DFDCD2] border-t border-[#1C1C1C]/12">


            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Cuéntanos tu idea en 1-2 líneas..."
                className="flex-1 w-full resize-none rounded-[6px] bg-[#F2EFE9] border border-[#1C1C1C]/20 px-3 py-2 text-sm text-[#1C1C1C] placeholder-[#45433E] focus:outline-hidden focus:ring-2 focus:ring-[#1C1C1C]/30"
                disabled={loading}
              />
              <button
                onClick={() => handleSend()}
                disabled={loading}
                className="h-11 w-11 flex items-center justify-center rounded-[6px] bg-[#1C1C1C] text-[#F2EFE9] font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Enviar mensaje"
              >
                {loading ? (
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                )}
              </button>
            </div>
            <p className="mt-1 text-xs text-[#57554F]">Enter envía · Shift+Enter nuevo renglón</p>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex h-12 w-12 items-center justify-center gap-2 rounded-[6px] bg-[#1C1C1C] text-[#F2EFE9] font-semibold transition md:h-11 md:w-auto md:px-4"
          aria-label="Habla con Navi, asistente comercial"
        >
          <svg aria-hidden="true" className="h-5 w-5 md:h-4 md:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
          </svg>
          <span className="hidden md:inline">Habla con Navi</span>
        </button>
      )}
    </div>
  );
}

export default CustomerAssistant;
