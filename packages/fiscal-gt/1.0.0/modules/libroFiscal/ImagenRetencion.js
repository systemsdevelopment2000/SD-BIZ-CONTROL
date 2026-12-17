import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { urlImagen } from './entes.repository.js';
export function ImagenRetencion({ ruta, alt, ancho = 96, alto = 64, vacio = 'Sin imagen' }) {
    const [url, setUrl] = useState(null);
    const [fallo, setFallo] = useState(false);
    useEffect(() => {
        let vivo = true;
        setUrl(null);
        setFallo(false);
        if (ruta) {
            if (ruta.startsWith('data:') || ruta.startsWith('http://') || ruta.startsWith('https://') || ruta.startsWith('/')) {
                setUrl(ruta);
            }
            else {
                urlImagen(ruta).then((u) => { if (vivo)
                    setUrl(u); }).catch(() => { if (vivo)
                    setFallo(true); });
            }
        }
        return () => { vivo = false; };
    }, [ruta]);
    return (_jsx("div", { style: {
            width: ancho, height: alto, border: '1px dashed var(--border-strong)', borderRadius: 'var(--r-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', overflow: 'hidden', flex: '0 0 auto',
        }, children: url
            ? _jsx("img", { src: url, alt: alt, style: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' } })
            : _jsx("span", { className: "muted", style: { fontSize: '.68rem', textAlign: 'center', padding: '.2rem' }, children: ruta ? (fallo ? 'No se pudo abrir' : '…') : vacio }) }));
}
