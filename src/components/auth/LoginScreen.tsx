import { RequestRecovery } from './PasswordRecovery';
import { administration } from '../../services/administration';
import { supabase } from '../../services/supabaseClient';
import React, { useState } from 'react';
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  TrendingUp, 
  ShoppingCart, 
  Package, 
  Users, 
  Truck, 
  Receipt, 
  Wallet, 
  BarChart3, 
  Settings, 
  ArrowRight,
  Building2,
  AlertCircle
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: { username: string; nombre: string; rol: string; mustChangePassword?: boolean; demo?: boolean }) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [recovering, setRecovering] = useState(false);

  const modules = [
    { name: 'Ventas', icon: TrendingUp },
    { name: 'Compras', icon: ShoppingCart },
    { name: 'Inventario', icon: Package },
    { name: 'Clientes', icon: Users },
    { name: 'Proveedores', icon: Truck },
    { name: 'Facturación', icon: Receipt },
    { name: 'Finanzas', icon: Wallet },
    { name: 'Reportes', icon: BarChart3 },
    { name: 'Administración', icon: Settings },
  ];

  const [loading, setLoading] = useState(false);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (rememberMe) localStorage.removeItem('sd_ephemeral');
    else localStorage.setItem('sd_ephemeral', '1');
    try {
      const tokens = await administration<{ access_token: string; refresh_token: string }>('login', { identifier: username, password });
      const { error } = await supabase.auth.setSession(tokens);
      if (error) throw error;
      setPassword('');
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#030917] relative overflow-hidden font-sans select-none p-4 sm:p-6 lg:p-12">
      {/* Fondo Arquitectura Corporativa Futurista con Efectos de Iluminación */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center opacity-25"
        style={{
          backgroundImage: `radial-gradient(circle at 75% 50%, rgba(2, 95, 245, 0.3) 0%, transparent 60%),
                            radial-gradient(circle at 25% 40%, rgba(5, 228, 253, 0.25) 0%, transparent 50%),
                            linear-gradient(135deg, #020b1e 0%, #030816 100%)`
        }}
      />

      {/* Haz de luz inferior azul neón */}
      <div className="absolute -bottom-24 -left-24 w-[600px] h-[300px] bg-gradient-to-tr from-cyan-400/30 via-blue-600/20 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-[600px] h-[300px] bg-gradient-to-bl from-blue-600/30 to-transparent blur-3xl pointer-events-none" />

      {/* Contenedor Principal Split (Izquierda Branding + Derecha Card de Login) */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        
        {/* LADO IZQUIERDO: Branding y Módulos del Sistema */}
        <div className="lg:col-span-7 flex flex-col justify-center space-y-8 text-center lg:text-left">
          {/* Logo Principal con Resplandor */}
          <div className="flex flex-col items-center lg:items-start space-y-3">
            <div className="relative inline-block">
              <img 
                src="/logo.png" 
                alt="SD BIZ CONTROL" 
                className="w-36 h-36 sm:w-44 sm:h-44 object-contain filter drop-shadow-[0_0_35px_rgba(5,228,253,0.65)]" 
              />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-400 tracking-tight drop-shadow-sm">
                SD BIZ CONTROL
              </h1>
              <p className="text-xs sm:text-sm font-extrabold text-cyan-400 tracking-[0.3em] uppercase mt-1">
                CONTROL EMPRESARIAL
              </p>
            </div>
          </div>

          {/* Grilla de 9 Módulos Principales (Fiel a la maqueta) */}
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-5 gap-2.5 sm:gap-3 max-w-xl mx-auto lg:mx-0">
            {modules.map((m, idx) => {
              const Icon = m.icon;
              return (
                <div 
                  key={idx}
                  className="bg-[#0b162c]/80 hover:bg-[#112345] border border-cyan-500/20 hover:border-cyan-400/50 rounded-xl p-3 flex flex-col items-center justify-center space-y-1.5 transition-all duration-300 shadow-lg shadow-black/40 group cursor-default"
                >
                  <Icon className="w-5 h-5 text-cyan-400 group-hover:text-white transition-colors" />
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-300 group-hover:text-cyan-200">
                    {m.name}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-slate-400 hidden lg:block max-w-md">
            Plataforma integral de facturación, contabilidad, inventarios y administración adaptada al marco regulatorio del SENIAT.
          </p>
        </div>

        {/* LADO DERECHO: Tarjeta de Iniciar Sesión (Glassmorphism exacto a la maqueta) */}
        <div className="lg:col-span-5 w-full max-w-md mx-auto">
          <div className="bg-[#071329]/90 border border-cyan-500/30 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(2,95,245,0.35)] backdrop-blur-2xl space-y-6">
            
            {/* Cabecera de la Tarjeta */}
            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-tr from-blue-600/30 to-cyan-400/20 border border-cyan-400/40 flex items-center justify-center shadow-inner">
                <Users className="w-7 h-7 text-cyan-400" />
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">
                Iniciar Sesión
              </h2>
              <p className="text-xs text-slate-400">
                Accede a tu cuenta en <span className="text-cyan-300 font-bold">SD BIZ CONTROL</span>
              </p>
            </div>

            {/* Alerta de Error */}
            {error && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center space-x-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Formulario */}
            {recovering ? <RequestRecovery initialUser={username} onClose={() => setRecovering(false)} /> : <>
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Campo Usuario */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-400/70">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    autoComplete="username" maxLength={40}
                    required
                    placeholder="Usuario"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-[#0d1c38]/90 border border-cyan-500/30 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all shadow-inner"
                  />
                </div>
              </div>

              {/* Campo Contraseña */}
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-cyan-400/70">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-3 bg-[#0d1c38]/90 border border-cyan-500/30 rounded-xl text-sm text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-cyan-300 transition-colors"
                    title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Opciones: Recordarme & Olvidé contraseña */}
              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <label className="flex items-center space-x-2 cursor-pointer hover:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded bg-[#0d1c38] border-cyan-500/40 text-cyan-500 focus:ring-cyan-400"
                  />
                  <span>Recordarme</span>
                </label>
                <button
                  type="button"
                  onClick={() => { setError(''); setPassword(''); setRecovering(true); }}
                  className="text-cyan-400 hover:text-cyan-300 font-semibold"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {/* Botón Iniciar Sesión con Icono */}
              <button
                type="submit" disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-400 hover:from-blue-500 hover:to-cyan-300 text-white font-extrabold text-sm rounded-xl shadow-[0_0_25px_rgba(2,95,245,0.6)] transition-all flex items-center justify-center space-x-2 active:scale-95"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </button>
            </form>
              <button type="button" className="mt-4 text-sm text-cyan-300" onClick={() => onLoginSuccess({ username: 'demo', nombre: 'Demostración', rol: 'Demo', demo: true })}>Explorar demostración</button>
            </>}

            {/* Footer con Branding dentro de la Card */}
            <div className="pt-4 border-t border-cyan-500/20 text-center">
              <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-300">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <span>SD BIZ CONTROL</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Control empresarial</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
