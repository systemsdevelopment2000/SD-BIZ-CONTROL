import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { playNotificationSound } from './../../../../../src/services/gtAdapter.js';
let nextId = 1;
const subscribers = new Set();
let current = [];
function emit() {
    subscribers.forEach((fn) => fn([...current]));
}
export function toast(message, kind = 'info', options = {}) {
    const item = { id: nextId++, message, kind };
    current = [...current, item];
    emit();
    if (!options.silent)
        playNotificationSound();
    setTimeout(() => {
        current = current.filter((t) => t.id !== item.id);
        emit();
    }, 3200);
}
export function ToastHost() {
    const [toasts, setToasts] = useState([]);
    useEffect(() => {
        subscribers.add(setToasts);
        setToasts([...current]);
        return () => {
            subscribers.delete(setToasts);
        };
    }, []);
    return createPortal(_jsx("div", { className: "toast-host", children: toasts.map((t) => (_jsx("div", { className: `toast ${t.kind}`, children: t.message }, t.id))) }), (document.getElementById('gt-portales') || document.body));
}
