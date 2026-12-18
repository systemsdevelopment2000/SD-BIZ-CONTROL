import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { useQuien } from '#fiscal-producto';
export function Quien({ nombre, correo, vacio = '' }) {
    const quien = useQuien();
    return _jsx(_Fragment, { children: quien(nombre, correo) || vacio });
}
