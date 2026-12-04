import { ResetPassword } from './components/auth/PasswordRecovery';
import { allowsWorkspaceTab, type WorkspaceMode } from './services/workspaceMode';
import React, { useState, useEffect, useRef } from 'react';
import { 
  EMPRESAS_DEMO, 
  SUCURSALES_DEMO, 
  ALMACENES_DEMO, 
  CLIENTES_DEMO, 
  PROVEEDORES_DEMO, 
  PRODUCTOS_DEMO, 
  FACTURAS_VENTA_DEMO, 
  KARDEX_DEMO, 
  ASIENTOS_DEMO 
} from './services/mockData';
import { getTasaVigenteBCV } from './services/bcvService';
import { fetchTasasEnVivo, TasasEnVivo, TASAS_DEFAULT } from './services/tasasLiveService';
import { Empresa, Sucursal, FacturaVenta, Producto, MovimientoKardex, AsientoContable } from './types';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, TabType } from './components/layout/Sidebar';
import { Dashboard } from './components/dashboard/Dashboard';
import { InvoiceScreen } from './components/sales/InvoiceScreen';
import { PosScreen } from './components/pos/PosScreen';
import { InventoryScreen } from './components/inventory/InventoryScreen';
import { PurchasesScreen } from './components/purchases/PurchasesScreen';
import { FiscalManager } from './components/fiscal/FiscalManager';
import { FinanceScreen } from './components/finance/FinanceScreen';
import { AccountingScreen } from './components/accounting/AccountingScreen';
import { ClientsScreen } from './components/clients/ClientsScreen';
import { SuppliersScreen } from './components/suppliers/SuppliersScreen';
import { ReportsScreen } from './components/reports/ReportsScreen';
import { UsersAndRolesScreen } from './components/users/UsersAndRolesScreen';
import { SettingsScreen } from './components/settings/SettingsScreen';
import { NotificationsDrawer } from './components/notifications/NotificationsDrawer';
import { HelpCenter } from './components/help/HelpCenter';
import { administration, SessionData } from './services/administration';
import { checkSupabaseConnection, supabase } from './services/supabaseClient';
import { LoginScreen } from './components/auth/LoginScreen';
import { ChangePasswordModal } from './components/auth/ChangePasswordModal';

interface UserSession {
  username: string;
  nombre: string;
  rol: string;
  mustChangePassword?: boolean;
  demo?: boolean;
}

export const App: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [demoMode, setDemoMode] = useState<WorkspaceMode>('pro');
  const [modePending, setModePending] = useState(false);
  const [modeError, setModeError] = useState('');
  const [recovery, setRecovery] = useState(false);
  const recoveryRef = useRef(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Estado de Tasas en Vivo
  const [tasasEnVivo, setTasasEnVivo] = useState<TasasEnVivo>(TASAS_DEFAULT);

  // Estado de Autenticación
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [account, setAccount] = useState<SessionData | null>(null);
  const [sessionError, setSessionError] = useState('');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMandatoryChangePassword, setIsMandatoryChangePassword] = useState(false);

  // Estado Central del ERP
  const [empresas] = useState<Empresa[]>(EMPRESAS_DEMO);
  const [empresaActiva, setEmpresaActiva] = useState<Empresa>(EMPRESAS_DEMO[0]);
  const [sucursales] = useState<Sucursal[]>(SUCURSALES_DEMO);
  const [sucursalActiva, setSucursalActiva] = useState<Sucursal>(SUCURSALES_DEMO[0]);
  const [tasaBCV, setTasaBCV] = useState(getTasaVigenteBCV());

  const [clientes, setClientes] = useState(CLIENTES_DEMO);
  const [proveedores, setProveedores] = useState(PROVEEDORES_DEMO);
  const [productos, setProductos] = useState<Producto[]>(PRODUCTOS_DEMO);
  const [facturas, setFacturas] = useState<FacturaVenta[]>(FACTURAS_VENTA_DEMO);
  const [kardex, setKardex] = useState<MovimientoKardex[]>(KARDEX_DEMO);
  const [asientos, setAsientos] = useState<AsientoContable[]>(ASIENTOS_DEMO);

  // Manejo de clase dark en <html>
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Cargar tasas en tiempo real desde la API
  const refrescarTasas = () => {
    fetchTasasEnVivo().then(datos => {
      setTasasEnVivo(datos);
      if (datos.bcvUSD?.promedio) {
        setTasaBCV(prev => ({
          ...prev,
          tasa: datos.bcvUSD.promedio,
          fechaVigencia: datos.bcvUSD.fechaActualizacion
        }));
      }
    });
  };

  useEffect(() => {
    refrescarTasas();
  }, []);

  // Verificar conexión Supabase al cargar
  useEffect(() => {
    checkSupabaseConnection().then(res => {
      console.log('Supabase Health:', res.message);
    });
  }, []);

  const handleLoginSuccess = (user: UserSession) => {
    setActiveTab('dashboard');
    setCurrentUser(user);
  };

  useEffect(() => {
    localStorage.removeItem('sd_user_password');
    localStorage.removeItem('sd_session');
    let current = true;
    let request = 0;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const id = ++request;
      if (session && (event === 'PASSWORD_RECOVERY' || recoveryRef.current ||
        new URLSearchParams(location.search).get('recuperacion') === '1')) {
        recoveryRef.current = true;
        setRecovery(true);
        return;
      }
      if (!session) {
        setAccount(null);
        if (event === 'SIGNED_OUT') setCurrentUser(null);
        return;
      }
      window.setTimeout(async () => {
        try {
          const info = await administration<SessionData>('session');
          if (!current || id !== request) return;
          setSessionError('');
          setAccount(info);
          setCurrentUser({
            username: info.profile.usuario || info.profile.email,
            nombre: info.profile.nombre_completo,
            rol: info.profile.roles?.nombre || 'Usuario',
            mustChangePassword: info.mustChangePassword
          });
          if (info.company) setEmpresaActiva(previous => ({ ...previous, ...info.company, id: previous.id }));
          if (info.mustChangePassword) {
            setIsMandatoryChangePassword(true);
            setIsChangePasswordOpen(true);
          }
        } catch (err) {
          if (!current || id !== request) return;
          setSessionError((err as Error).message);
          setCurrentUser(null);
        }
      }, 0);
    });
    return () => { current = false; data.subscription.unsubscribe(); };
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    setAccount(null);
    setActiveTab('dashboard');
    setIsChangePasswordOpen(false);
    setIsMandatoryChangePassword(false);
    void supabase.auth.signOut();
  };

  const mode = currentUser?.demo ? demoMode : account?.profile.modo_interfaz ?? 'pro';
  const cambiarModo = async (next: WorkspaceMode) => {
    if (modePending || next === mode) return;
    setModeError('');
    if (currentUser?.demo) {
      setDemoMode(next);
    } else {
      const id = account?.profile.id;
      if (!id) return;
      setModePending(true);
      try {
        await administration('saveWorkspaceMode', { mode: next });
        setAccount(previous => previous?.profile.id === id ? { ...previous, profile: { ...previous.profile, modo_interfaz: next } } : previous);
      } catch (error) {
        setModeError((error as Error).message);
        return;
      } finally {
        setModePending(false);
      }
    }
    setActiveTab(tab => allowsWorkspaceTab(next, tab) ? tab : 'dashboard');
  };

  const canView = (tab: TabType) => {
    if (!allowsWorkspaceTab(mode, tab)) return false;
    if (tab === 'dashboard' || tab === 'help' || tab === 'settings') return true;
    if (tab === 'users') return Boolean(account?.admin);
    if (account?.admin || currentUser?.demo) return true;
    const modules: Partial<Record<TabType, string[]>> = {
      sales: ['ventas'], pos: ['pos'], inventory: ['inventario'], purchases: ['compras'],
      clients: ['clientes'], suppliers: ['proveedores'], fiscal: ['libros', 'retenciones'],
      finance: ['finanzas'], accounting: ['contabilidad'], reports: ['reportes']
    };
    return modules[tab]?.some(module => account?.permissions[module]?.ver === true) ?? false;
  };
  const permisosAlmacenes = account?.permissions.almacenes;
  const almacenesVisibles = ALMACENES_DEMO.filter(almacen =>
    currentUser?.demo || account?.admin || ['TOTAL', 'LECTURA'].includes(String(permisosAlmacenes?.[almacen.codigo]))
  );
  const visibleTab = canView(activeTab) ? activeTab : 'dashboard';

  // Función atómica cuando se emite una factura (Impacta Ventas, Inventario, CxC y Contabilidad)
  const handleNuevaFactura = (nuevaFactura: FacturaVenta) => {
    // 1. Agregar a Facturas
    setFacturas([nuevaFactura, ...facturas]);

    // 2. Descontar Inventario y generar Kardex
    const nuevosKardex: MovimientoKardex[] = [];
    const productosActualizados = productos.map(prod => {
      const linea = nuevaFactura.detalles.find(d => d.productoId === prod.id);
      if (linea && prod.tipoProducto === 'BIEN') {
        const cant = linea.cantidad;
        const existAnterior = prod.stockActual;
        const existPosterior = Math.max(0, existAnterior - cant);

        nuevosKardex.push({
          id: `kdx-${Date.now()}-${prod.id}`,
          fechaHora: `${nuevaFactura.fechaEmision} ${nuevaFactura.horaEmision}`,
          productoId: prod.id,
          almacenId: 'alm-001',
          tipoMovimiento: 'SALIDA_VENTA',
          cantidad: cant,
          costoUnitarioUSD: prod.costoPromedioUSD,
          costoTotalUSD: cant * prod.costoPromedioUSD,
          existenciaAnterior: existAnterior,
          existenciaPosterior: existPosterior,
          documentoTipo: 'FACTURA_VENTA',
          documentoNumero: `${nuevaFactura.serie}-${nuevaFactura.numeroFactura}`,
          usuario: currentUser ? currentUser.nombre : 'Carlos Mendoza'
        });

        return { ...prod, stockActual: existPosterior };
      }
      return prod;
    });

    setProductos(productosActualizados);
    if (nuevosKardex.length > 0) {
      setKardex([...nuevosKardex, ...kardex]);
    }

    // 3. Generar Asiento Contable Automático en Partida Doble
    const astNumero = `AST-${Date.now().toString().slice(-6)}`;
    const nuevoAsiento: AsientoContable = {
      id: `ast-${Date.now()}`,
      numeroAsiento: astNumero,
      fecha: nuevaFactura.fechaEmision,
      descripcion: `Facturación Fiscal N° ${nuevaFactura.serie}-${nuevaFactura.numeroFactura} (${nuevaFactura.cliente.razonSocial})`,
      origen: 'FACTURA_VENTA',
      lineas: [
        {
          cuentaCodigo: nuevaFactura.condicionPago === 'CONTADO' ? '1.1.01.02.001' : '1.1.02.01.001',
          cuentaNombre: nuevaFactura.condicionPago === 'CONTADO' ? 'Caja Divisas / Bancos' : 'Cuentas por Cobrar Clientes',
          debeUSD: nuevaFactura.totalFacturaUSD,
          haberUSD: 0,
          debeVES: nuevaFactura.totalFacturaVES,
          haberVES: 0
        },
        {
          cuentaCodigo: '4.1.01.01.001',
          cuentaNombre: 'Ventas de Mercancías Gravadas 16%',
          debeUSD: 0,
          haberUSD: nuevaFactura.baseImponibleGeneralUSD,
          debeVES: 0,
          haberVES: nuevaFactura.baseImponibleGeneralUSD * nuevaFactura.tasaBCVAplicada
        },
        {
          cuentaCodigo: '2.1.03.01.001',
          cuentaNombre: 'Débito Fiscal IVA por Enterar (16%)',
          debeUSD: 0,
          haberUSD: nuevaFactura.montoIVAGeneralUSD,
          debeVES: 0,
          haberVES: nuevaFactura.montoIVAGeneralUSD * nuevaFactura.tasaBCVAplicada
        }
      ],
      totalDebeUSD: nuevaFactura.totalFacturaUSD,
      totalHaberUSD: nuevaFactura.totalFacturaUSD,
      totalDebeVES: nuevaFactura.totalFacturaVES,
      totalHaberVES: nuevaFactura.totalFacturaVES
    };

    setAsientos([nuevoAsiento, ...asientos]);
  };

  if (recovery) {
    return <ResetPassword onClose={() => {
      const url = new URL(location.href);
      url.searchParams.delete('recuperacion');
      url.hash = '';
      history.replaceState(null, '', url);
      recoveryRef.current = false;
      setRecovery(false);
      handleLogout();
    }} />;
  }

  // Si no está autenticado, mostrar pantalla de Login
  if (!currentUser) {
    return <><LoginScreen onLoginSuccess={handleLoginSuccess} />{sessionError && <p role="alert" className="fixed bottom-4 right-4 z-50 rounded bg-rose-950 p-3 text-white">{sessionError}</p>}</>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-sd-obsidian text-slate-800 dark:text-sd-pearl font-sans transition-colors">
      {/* Barra de Navegación Superior */}
      <Navbar
        empresas={empresas}
        empresaActiva={empresaActiva}
        onSelectEmpresa={setEmpresaActiva}
        sucursales={sucursales}
        sucursalActiva={sucursalActiva}
        onSelectSucursal={setSucursalActiva}
        tasaBCV={tasaBCV}
        tasasEnVivo={tasasEnVivo}
        onRefreshTasas={refrescarTasas}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        onOpenHelp={() => setActiveTab('help')}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenChangePassword={() => {
          if (currentUser.mustChangePassword) return;
          setIsMandatoryChangePassword(false);
          setIsChangePasswordOpen(true);
        }}
        onLogout={handleLogout}
        currentUser={currentUser}
        onToggleSidebar={() => setIsSidebarCollapsed(prev => !prev)}
      />

      {!currentUser.mustChangePassword && (
        <div className="flex items-center justify-end gap-3 border-b border-slate-300 px-4 py-2 dark:border-slate-700">
          {modeError && <p role="alert" className="text-sm text-rose-500">{modeError}</p>}
          <div role="group" aria-label="Modo de SD-BIZ" className="inline-flex rounded-full bg-slate-200 p-1 dark:bg-slate-800">
            {(['lite', 'pro'] as const).map(option => (
              <button type="button" key={option} aria-pressed={mode === option} disabled={modePending}
                className={'rounded-full px-4 py-1 text-sm font-bold ' + (mode === option ? 'bg-blue-700 text-white' : 'text-slate-700 dark:text-slate-300')}
                onClick={() => void cambiarModo(option)}>
                {option === 'lite' ? 'Lite' : 'Pro'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Menú Lateral Plegable */}
        <Sidebar
          activeTab={visibleTab}
          canView={canView}
          setActiveTab={tab => { if (canView(tab)) setActiveTab(tab); }}
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
        />

        {/* Área Principal de Contenido */}
        <main className="flex-1 overflow-y-auto">
          {currentUser.mustChangePassword ? null : <>
          {visibleTab === 'dashboard' && (
            <Dashboard
              empresa={empresaActiva}
              facturas={facturas}
              tasaBCV={tasaBCV}
              onNavigateTab={tab => { if (canView(tab)) setActiveTab(tab); }}
            />
          )}

          {visibleTab === 'sales' && (
            <InvoiceScreen key={mode}
              advanced={mode === 'pro'}
              empresa={empresaActiva}
              clientes={clientes}
              productos={productos}
              facturas={facturas}
              onEmitirFactura={handleNuevaFactura}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'pos' && (
            <PosScreen
              empresa={empresaActiva}
              productos={productos}
              clientes={clientes}
              tasaBCV={tasaBCV}
              onCompletarVentaPOS={handleNuevaFactura}
            />
          )}

          {visibleTab === 'inventory' && (
            <InventoryScreen
              productos={productos}
              almacenes={almacenesVisibles}
              kardex={kardex.filter(movimiento => almacenesVisibles.some(almacen => almacen.id === movimiento.almacenId))}
              tasaBCV={tasaBCV}
              onCrearProducto={(nuevo) => setProductos([nuevo, ...productos])}
            />
          )}

          {visibleTab === 'purchases' && (
            <PurchasesScreen
              empresa={empresaActiva}
              proveedores={proveedores}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'clients' && (
            <ClientsScreen
              empresa={empresaActiva}
            />
          )}

          {visibleTab === 'suppliers' && (
            <SuppliersScreen
              empresa={empresaActiva}
              proveedores={proveedores}
              tasaBCV={tasaBCV}
              onCrearProveedor={(nuevo) => setProveedores([nuevo, ...proveedores])}
            />
          )}

          {visibleTab === 'fiscal' && (
            <FiscalManager
              empresa={empresaActiva}
              facturasVenta={facturas}
              facturasCompra={[]}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'finance' && (
            <FinanceScreen
              empresa={empresaActiva}
              clientes={clientes}
              proveedores={proveedores}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'accounting' && (
            <AccountingScreen
              empresa={empresaActiva}
              asientos={asientos}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'reports' && (
            <ReportsScreen
              empresa={empresaActiva}
              tasaBCV={tasaBCV}
            />
          )}

          {visibleTab === 'users' && (
            <UsersAndRolesScreen
              empresa={empresaActiva}
            />
          )}

          {visibleTab === 'settings' && (
            <SettingsScreen
              advanced={mode === 'pro'}
              empresa={empresaActiva}
              tasaBCV={tasaBCV}
              onUpdateEmpresa={setEmpresaActiva}
              account={account}
              onAccountChange={info => {
                setAccount(info);
                setCurrentUser(user => user && { ...user, nombre: info.profile.nombre_completo });
              }}
              onOpenChangePassword={() => setIsChangePasswordOpen(true)}
            />
          )}

          {visibleTab === 'help' && (
            <HelpCenter tasaBCV={tasaBCV.tasa} />
          )}
          </>}
        </main>
      </div>

      {/* Panel Lateral de Notificaciones (Drawer) */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        preferences={account?.profile.preferencias?.notifModulos}
      />

      {/* Modal de Cambio de Contraseña */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen && !currentUser.demo}
        isMandatory={isMandatoryChangePassword}
        onClose={() => setIsChangePasswordOpen(false)}
        onSuccess={() => {
          if (currentUser) {
            const updated = { ...currentUser, mustChangePassword: false };
            setCurrentUser(updated);
            setIsMandatoryChangePassword(false);
          }
        }}
      />
    </div>
  );
};

export default App;
