import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: { username: string; nombre: string; rol: string; mustChangePassword?: boolean }) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    // Obtener credenciales guardadas en localStorage o usar la predeterminada
    const savedPassword = localStorage.getItem('sd_user_password') || '123456';
    const savedUser = localStorage.getItem('sd_user_name') || 'administrador';

    if (cleanUser === savedUser && cleanPass === savedPassword) {
      const isDefaultPass = cleanPass === '123456';
      onLoginSuccess({
        username: savedUser,
        nombre: 'Carlos Mendoza',
        rol: 'Superadministrador',
        mustChangePassword: isDefaultPass
      });
    } else {
      setError('Credenciales incorrectas. Verifique su usuario y contraseña.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-sd-obsidian text-white p-4 relative overflow-hidden">
      {/* Luces y efectos de fondo */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sd-electric/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-sd-cyan/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10">
        {/* Contenedor del Formulario */}
        <div className="bg-sd-obsidian/90 border border-sd-charcoal rounded-3xl p-8 shadow-2xl backdrop-blur-xl space-y-6">
          {/* Logo y Encabezado */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <img 
                src="/logo.png" 
                alt="SD BIZ CONTROL" 
                className="w-20 h-20 object-contain drop-shadow-[0_0_20px_rgba(2,95,245,0.6)]" 
              />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                SD BIZ CONTROL
              </h1>
              <p className="text-xs text-sd-cyan font-bold uppercase tracking-wider mt-0.5">
                ERP de Facturación & Administración
              </p>
            </div>
          </div>

          {/* Mensaje de Error */}
          {error && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center space-x-2 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleLogin} className="space-y-4">
            {/* Campo Usuario */}
            <div>
              <label className="block text-xs font-bold text-sd-silver mb-1.5 uppercase tracking-wider">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sd-steel">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Ej: administrador"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-sd-charcoal/50 border border-sd-metallic/40 rounded-xl text-sm text-white placeholder-sd-steel focus:outline-none focus:border-sd-cyan transition-colors"
                />
              </div>
            </div>

            {/* Campo Contraseña con botón de Ver/Ocultar */}
            <div>
              <label className="block text-xs font-bold text-sd-silver mb-1.5 uppercase tracking-wider">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sd-steel">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 bg-sd-charcoal/50 border border-sd-metallic/40 rounded-xl text-sm text-white placeholder-sd-steel focus:outline-none focus:border-sd-cyan transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-sd-steel hover:text-white transition-colors"
                  title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Botón de Ingreso */}
            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-sd-electric to-sd-sky hover:opacity-95 text-white font-black text-sm rounded-xl shadow-lg shadow-sd-electric/30 transition-all flex items-center justify-center space-x-2 mt-2 active:scale-95"
            >
              <span>INICIAR SESIÓN</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Tarjeta Informativa de Credenciales Iniciales */}
          <div className="p-3 bg-sd-midnight/60 border border-sd-royal/60 rounded-2xl text-[11px] text-sd-pearl space-y-1">
            <div className="flex items-center space-x-1.5 font-bold text-sd-cyan">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Acceso Inicial de Demostración:</span>
            </div>
            <div className="text-sd-silver pl-5">
              • Usuario: <span className="font-mono text-white font-bold">administrador</span><br />
              • Contraseña: <span className="font-mono text-white font-bold">123456</span>
            </div>
            <p className="text-[10px] text-sd-steel italic pl-5 pt-0.5">
              (El sistema solicitará el cambio de clave tras el primer ingreso).
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-sd-steel mt-6">
          SD BIZ CONTROL © 2026 · Systems Development · Normativa SENIAT
        </p>
      </div>
    </div>
  );
};
