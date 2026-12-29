import { useEffect } from 'react';
import { createPortal } from 'react-dom';

let activeModalCount = 0;
let previousBodyOverflow = '';

/**
 * Renderiza modais/lightboxes diretamente no document.body (via Portal)
 * garantindo centralização absoluta na viewport (100dvh) independente do scroll
 * da página ou de qualquer ancestro com transform/overflow, e trava o scroll de fundo.
 */
export const ModalPortal = ({ children }) => {
    useEffect(() => {
        if (typeof document === 'undefined') return undefined;
        if (activeModalCount === 0) {
            previousBodyOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
        }
        activeModalCount += 1;

        return () => {
            activeModalCount = Math.max(0, activeModalCount - 1);
            if (activeModalCount === 0) {
                document.body.style.overflow = previousBodyOverflow;
            }
        };
    }, []);

    if (typeof document === 'undefined' || !document.body) {
        return children;
    }

    return createPortal(children, document.body);
};
