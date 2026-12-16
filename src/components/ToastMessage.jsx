import React, { useEffect } from 'react';
import { Check } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export const ToastMessage = () => {
    const { toastMsg, setToastMsg } = useAppContext();

    useEffect(() => {
        if (!toastMsg) return;
        const timer = setTimeout(() => {
            setToastMsg(null);
        }, 2800);
        return () => clearTimeout(timer);
    }, [toastMsg, setToastMsg]);

    if (!toastMsg) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 animate-in pointer-events-none w-[92%] max-w-sm flex justify-center"
        >
            <div className="bg-[#2C2D35] text-zinc-100 text-xs font-semibold py-3 px-4 rounded-xl shadow-xl border border-white/[0.12] flex items-center gap-2.5">
                <span className="size-5 rounded-full bg-[#FF1457]/20 text-[#FF1457] flex items-center justify-center shrink-0">
                    <Check size={13} strokeWidth={2.5} />
                </span>
                <span className="leading-snug">{toastMsg}</span>
            </div>
        </div>
    );
};
