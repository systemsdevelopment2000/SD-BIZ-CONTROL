import React, { useState } from 'react';
import { MessageSquare, Copy, Check, Send, X, ExternalLink } from 'lucide-react';
import { compartirPorWhatsapp, sinSelectorDeEmoji } from '../../services/whatsappService';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  titulo: string;
  texto: string;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({
  isOpen,
  onClose,
  titulo,
  texto
}) => {
  const [copiado, setCopiado] = useState(false);

  if (!isOpen) return null;

  const handleCopiar = () => {
    navigator.clipboard.writeText(sinSelectorDeEmoji(texto));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const handleEnviar = () => {
    compartirPorWhatsapp(texto);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#071329] border border-cyan-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white">{titulo}</h3>
            <p className="text-xs text-slate-400">
              Comparte el reporte por WhatsApp con formato y emojis inteligentes
            </p>
          </div>
        </div>

        {/* Vista Previa del Mensaje */}
        <div className="bg-[#040c1d] border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-200 whitespace-pre-wrap max-h-64 overflow-y-auto mb-4 select-all">
          {texto}
        </div>

        {/* Botones de Acción */}
        <div className="flex items-center justify-end space-x-3">
          <button
            onClick={handleCopiar}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center space-x-1.5 transition-all"
          >
            {copiado ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copiado ? '¡Copiado!' : 'Copiar Texto'}</span>
          </button>

          <button
            onClick={handleEnviar}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center space-x-1.5 shadow-[0_0_15px_rgba(16,185,129,0.4)] transition-all transform active:scale-95"
          >
            <Send className="w-4 h-4" />
            <span>Enviar a WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
};
