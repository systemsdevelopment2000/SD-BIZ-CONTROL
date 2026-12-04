import { administration } from '../../services/administration';
import { supabase } from '../../services/supabaseClient';
import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Check, X, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMandatory?: boolean; // Si es obligatorio cuando se asigna acceso temporal
  onSuccess: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  onClose,
  isMandatory = false,
  onSuccess
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 10) {
      setError('La nueva contraseña debe tener al menos 10 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('La confirmación de la contraseña no coincide.');
      return;
    }

    if (busy) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      const email = data.session?.user.email;
      if (!email) throw new Error('Vuelve a iniciar sesión.');
      await administration('changePassword', { current: currentPassword, next: newPassword });
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password: newPassword });
      if (authError) {
        await supabase.auth.signOut({ scope: 'local' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError((err as Error).message);
      return;
    } finally {
      setBusy(false);
    }
    setSuccess(true);

    setTimeout(() => {
      setSuccess(false);
      onSuccess();
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-sd-obsidian border border-sd-charcoal rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5 text-white">
        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-sd-charcoal pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-sd-electric/20 text-sd-cyan">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">
                {isMandatory ? 'Cambio Obligatorio de Clave' : 'Cambiar Contraseña'}
              </h3>
              <p className="text-[11px] text-sd-silver">
                {isMandatory ? 'Actualiza la contraseña temporal para continuar.' : 'Actualice sus credenciales de acceso.'}
              </p>
            </div>
          </div>
          {!isMandatory && (
            <button
              onClick={onClose}
              className="text-sd-steel hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Mensaje de Éxito */}
        {success && (
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>¡Contraseña actualizada exitosamente!</span>
          </div>
        )}

        {/* Mensaje de Error */}
        {error && (
          <div className="p-3 bg-rose-500/20 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Contraseña Actual */}
          <div>
            <label className="block font-bold text-sd-silver mb-1 uppercase tracking-wider">
              Contraseña Actual
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                placeholder="Ingrese clave actual"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full pl-3 pr-10 py-2.5 bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl text-sm text-white focus:outline-none focus:border-sd-cyan"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-sd-steel hover:text-white"
                title={showCurrent ? 'Ocultar' : 'Ver'}
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Nueva Contraseña */}
          <div>
            <label className="block font-bold text-sd-silver mb-1 uppercase tracking-wider">
              Nueva Contraseña (mínimo 6 caracteres)
            </label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Nueva clave"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-3 pr-10 py-2.5 bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl text-sm text-white focus:outline-none focus:border-sd-cyan"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-sd-steel hover:text-white"
                title={showNew ? 'Ocultar' : 'Ver'}
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirmar Nueva Contraseña */}
          <div>
            <label className="block font-bold text-sd-silver mb-1 uppercase tracking-wider">
              Confirmar Nueva Contraseña
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                required
                placeholder="Repita nueva clave"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-3 pr-10 py-2.5 bg-sd-charcoal/60 border border-sd-metallic/50 rounded-xl text-sm text-white focus:outline-none focus:border-sd-cyan"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-sd-steel hover:text-white"
                title={showConfirm ? 'Ocultar' : 'Ver'}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit" disabled={busy || success}
              className="w-full py-2.5 bg-gradient-to-r from-sd-electric to-sd-sky hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Nueva Contraseña</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
