import { demoPartidas } from './services/demoPartidas';
import { useOperaciones } from './services/operaciones';
import { EmpresaForm, Operaciones } from './components/Operaciones';
import { allowsWorkspaceTab, type WorkspaceMode } from './services/workspaceMode';
import React, { useState, useEffect } from 'react';
import {
  EMPRESAS_DEMO,
  SUCURSALES_DEMO,
  ALMACENES_DEMO,
  CLIENTES_DEMO,
  PROVEEDORES_DEMO,
  PRODUCTOS_DEMO,
  FACTURAS_VENTA_DEMO,
  KARDEX_DEMO,
  ASIENTOS_DEMO,
} from './services/mockData';
import { getTasaVigenteBCV } from './services/bcvService';
import { fetchTasasEnVivo, TasasEnVivo, TASAS_DEFAULT } from './services/tasasLiveService';
import { Empresa, Sucursal, FacturaVenta, Producto, MovimientoKardex, AsientoContable } from './types';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, TabType } from './components/layout/Sidebar';
const Dashboard = React.lazy(() =>
  import('./components/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })),
);
const InvoiceScreen = React.lazy(() =>
  import('./components/sales/InvoiceScreen').then((m) => ({ default: m.InvoiceScreen })),
);
const PosScreen = React.lazy(() => import('./components/pos/PosScreen').then((m) => ({ default: m.PosScreen })));
const InventoryScreen = React.lazy(() =>
  import('./components/inventory/InventoryScreen').then((m) => ({ default: m.InventoryScreen })),
);
const PurchasesScreen = React.lazy(() =>
  import('./components/purchases/PurchasesScreen').then((m) => ({ default: m.PurchasesScreen })),
);
const FiscalManager = React.lazy(() =>
  import('./components/fiscal/FiscalManager').then((m) => ({ default: m.FiscalManager })),
);
const FinanceScreen = React.lazy(() =>
  import('./components/finance/FinanceScreen').then((m) => ({ default: m.FinanceScreen })),
);
const AccountingScreen = React.lazy(() =>
  import('./components/accounting/AccountingScreen').then((m) => ({ default: m.AccountingScreen })),
);
const ClientsScreen = React.lazy(() =>
  import('./components/clients/ClientsScreen').then((m) => ({ default: m.ClientsScreen })),
);
const SuppliersScreen = React.lazy(() =>
  import('./components/suppliers/SuppliersScreen').then((m) => ({ default: m.SuppliersScreen })),
);
const ReportsScreen = React.lazy(() =>
  import('./components/reports/ReportsScreen').then((m) => ({ default: m.ReportsScreen })),
);
const UsersAndRolesScreen = React.lazy(() =>
  import('./components/users/UsersAndRolesScreen').then((m) => ({ default: m.UsersAndRolesScreen })),
);
const SettingsScreen = React.lazy(() =>
  import('./components/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })),
);
const NotificationsDrawer = React.lazy(() =>
  import('./components/notifications/NotificationsDrawer').then((m) => ({ default: m.NotificationsDrawer })),
);
const HelpCenter = React.lazy(() =>
  import('./components/help/HelpCenter').then((m) => ({ default: m.HelpCenter })),
);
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
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => window.innerWidth < 800);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [demoMode, setDemoMode] = useState<WorkspaceMode>('pro');
  const [modePending, setModePending] = useState(false);
  const [modeError, setModeError] = useState('');
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Estado de Tasas en Vivo
  const [tasasEnVivo, setTasasEnVivo] = useState<TasasEnVivo>(TASAS_DEFAULT);

  // Estado de Autenticación
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [account, setAccount] = useState<SessionData | null>(null);
  const [sessionError, setSessionError] = useState('');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isMandatoryChangePassword, setIsMandatoryChangePassword] = useState(false);

  const { estado, leer, guardar, busy, error } = useOperaciones(
    currentUser && !currentUser.demo && !currentUser.mustChangePassword ? account?.profile.id : undefined,
  );
  const live = currentUser?.demo ? undefined : estado;
  const sede = live?.sede;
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
    fetchTasasEnVivo().then((datos) => {
      setTasasEnVivo(datos);
      if (datos.bcvUSD?.promedio) {
        setTasaBCV((prev) => ({
          ...prev,
          tasa: datos.bcvUSD.promedio,
          fechaVigencia: datos.bcvUSD.fechaActualizacion,
        }));
      }
    });
  };

  useEffect(() => {
    refrescarTasas();
  }, []);

  // Verificar conexión Supabase al cargar
  useEffect(() => {
    checkSupabaseConnection().then((res) => {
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
            username: info.profile.usuario || 'Usuario',
            nombre: info.profile.nombre_completo,
            rol: info.profile.roles?.nombre || 'Usuario',
            mustChangePassword: info.mustChangePassword,
          });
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
    return () => {
      current = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    setAccount(null);
    setActiveTab('dashboard');
    setIsChangePasswordOpen(false);
    setIsMandatoryChangePassword(false);
    void supabase.auth.signOut();
  };

  const mode = currentUser?.demo ? demoMode : (account?.profile.modo_interfaz ?? 'pro');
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
        setAccount((previous) =>
          previous?.profile.id === id
            ? { ...previous, profile: { ...previous.profile, modo_interfaz: next } }
            : previous,
        );
      } catch (error) {
        setModeError((error as Error).message);
        return;
      } finally {
        setModePending(false);
      }
    }
    setActiveTab((tab) => (allowsWorkspaceTab(next, tab) ? tab : 'dashboard'));
  };

  const canView = (tab: TabType) => {
    if (!allowsWorkspaceTab(mode, tab)) return false;
    if (tab === 'dashboard' || tab === 'help' || tab === 'settings') return true;
    if (tab === 'users') return Boolean(account?.admin);
    if (currentUser?.demo && ['transfers', 'rrhh', 'catalog', 'taxes'].includes(tab)) return false;
    if (account?.admin || currentUser?.demo) return true;
    const modules: Partial<Record<TabType, string[]>> = {
      sales: ['ventas'],
      pos: ['pos'],
      inventory: ['inventario'],
      transfers: ['salidas'],
      rrhh: ['rrhh'],
      catalog: ['catalogo'],
      taxes: ['retenciones'],
      purchases: ['compras'],
      clients: ['clientes'],
      suppliers: ['proveedores'],
      fiscal: ['libros', 'retenciones'],
      finance: ['finanzas'],
      accounting: ['contabilidad'],
      reports: ['reportes'],
    };
    return modules[tab]?.some((module) => account?.permissions[module]?.ver === true) ?? false;
  };
  const permisosAlmacenes = account?.permissions.almacenes;
  const almacenesVisibles = ALMACENES_DEMO.filter(
    (almacen) =>
      currentUser?.demo ||
      account?.admin ||
      ['TOTAL', 'LECTURA'].includes(String(permisosAlmacenes?.[almacen.codigo])),
  );
  const visibleTab = canView(activeTab) ? activeTab : 'dashboard';

  // Función atómica cuando se emite una factura (Impacta Ventas, Inventario, CxC y Contabilidad)
  const handleNuevaFactura = async (nuevaFactura: FacturaVenta) => {
    if (!currentUser?.demo) {
      const { id, estado } = await guardar(visibleTab === 'pos' ? 'pos' : 'venta', {
        clienteId: nuevaFactura.clienteId,
        tasa: nuevaFactura.tasaBCVAplicada,
        medio: nuevaFactura.medio,
        pagoUSD: nuevaFactura.pagoUSD,
        pagoVES: nuevaFactura.pagoVES,
        condicionPago: nuevaFactura.condicionPago,
        totalFacturaUSD: nuevaFactura.totalFacturaUSD,
        detalles: nuevaFactura.detalles.map(({ productoId, cantidad, precioUnitarioUSD }) => ({
          productoId,
          cantidad,
          precioUnitarioUSD,
        })),
      });
      return estado.facturas.find((f) => f.id === id)!;
    }
    const cantidad = (id: string) =>
      nuevaFactura.detalles.filter((d) => d.productoId === id).reduce((n, d) => n + d.cantidad, 0);
    if (productos.some((p) => p.tipoProducto === 'BIEN' && cantidad(p.id) > p.stockActual))
      throw Error('Existencia insuficiente.');
    nuevaFactura.almacenId = almacenesVisibles[0]?.id;
    nuevaFactura.sucursalId = sucursalActiva.id;
    const lineas = demoPartidas(nuevaFactura);
    // 1. Agregar a Facturas
    setFacturas([nuevaFactura, ...facturas]);

    // 2. Descontar Inventario y generar Kardex
    const nuevosKardex: MovimientoKardex[] = [];
    const productosActualizados = productos.map((prod) => {
      const linea = nuevaFactura.detalles.find((d) => d.productoId === prod.id);
      if (linea && prod.tipoProducto === 'BIEN') {
        const cant = cantidad(prod.id);
        const existAnterior = prod.stockActual;
        const existPosterior = existAnterior - cant;

        nuevosKardex.push({
          id: `kdx-${Date.now()}-${prod.id}`,
          fechaHora: `${nuevaFactura.fechaEmision} ${nuevaFactura.horaEmision}`,
          productoId: prod.id,
          almacenId: nuevaFactura.almacenId,
          tipoMovimiento: 'SALIDA_VENTA',
          cantidad: cant,
          costoUnitarioUSD: prod.costoPromedioUSD,
          costoTotalUSD: cant * prod.costoPromedioUSD,
          existenciaAnterior: existAnterior,
          existenciaPosterior: existPosterior,
          documentoTipo: 'FACTURA_VENTA',
          documentoNumero: `${nuevaFactura.serie}-${nuevaFactura.numeroFactura}`,
          usuario: currentUser ? currentUser.nombre : 'Carlos Mendoza',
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
      lineas,
      totalDebeUSD: nuevaFactura.totalFacturaUSD,
      totalHaberUSD: nuevaFactura.totalFacturaUSD,
      totalDebeVES: nuevaFactura.totalFacturaVES,
      totalHaberVES: nuevaFactura.totalFacturaVES,
    };

    setAsientos([nuevoAsiento, ...asientos]);
    return nuevaFactura;
  };

  // Si no está autenticado, mostrar pantalla de Login
  if (!currentUser) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
        {sessionError && (
          <p role="alert" className="fixed bottom-4 right-4 z-50 rounded bg-rose-950 p-3 text-white">
            {sessionError}
          </p>
        )}
      </>
    );
  }

  if (!currentUser.demo && !currentUser.mustChangePassword && (!sede || !account)) {
    return (
      <main className="mx-auto max-w-3xl space-y-5 p-8 dark:bg-slate-950 dark:text-white">
        <h1 className="text-2xl font-bold">SD-BIZ CONTROL</h1>
        {error && <p role="alert">{error}</p>}
        {busy && <p>Cargando datos…</p>}
        {account &&
          live &&
          !busy &&
          (account.admin ? (
            <EmpresaForm account={account} guardar={guardar} />
          ) : (
            <p>Solicita acceso a la empresa y al almacén en Usuarios y roles.</p>
          ))}
        <button disabled={busy} className="mr-5" onClick={() => void leer()}>
          Actualizar
        </button>
        <button onClick={handleLogout}>Cerrar sesión</button>
      </main>
    );
  }
  const actual = sede?.empresa ?? empresaActiva;
  const tasa = live ? { ...tasaBCV, tasa: live.tasa || 0, fechaVigencia: live.fecha } : tasaBCV;
  const permitir = (module: string) =>
    !!currentUser.demo ||
    Boolean(sede?.acceso === 'TOTAL' && live?.tasa && (account?.admin || account?.permissions[module]?.crear));
  const comunes = {
    empresa: actual,
    tasaBCV: tasa,
    productos: live?.productos ?? productos,
    clientes: live?.clientes ?? clientes,
    sede,
  };
  return (
    <React.Suspense fallback={<p className="p-6">Cargando módulo…</p>}>
      <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-sd-obsidian text-slate-800 dark:text-sd-pearl font-sans transition-colors">
        {/* Barra de Navegación Superior */}
        <Navbar
          empresas={
            live ? Array.from(new Map(live.sedes.map((a) => [a.empresaId, a.empresa])).values()) : empresas
          }
          empresaActiva={actual}
          onSelectEmpresa={(emp) =>
            live ? void leer(live.sedes.find((a) => a.empresaId === emp.id)?.id) : setEmpresaActiva(emp)
          }
          sucursales={live?.sedes.map((a) => a.sucursal) ?? sucursales}
          sucursalActiva={sede?.sucursal ?? sucursalActiva}
          onSelectSucursal={setSucursalActiva}
          tasaBCV={tasa}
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
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
        />

        {live && sede && (
          <div className="flex flex-wrap items-center gap-3 bg-slate-900 px-4 py-2 text-xs text-white">
            <select
              className="rounded bg-slate-800 p-2"
              aria-label="Sucursal y almacén"
              disabled={busy}
              value={sede.id}
              onChange={(ev) => void leer(ev.target.value)}
            >
              {live.sedes
                .filter((a) => a.empresaId === actual.id)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.sucursal.nombre} · {a.nombre} · {a.acceso}
                  </option>
                ))}
            </select>
            <button disabled={busy} onClick={() => void leer(sede.id)}>
              {busy ? 'Procesando…' : 'Actualizar datos'}
            </button>
            <span>
              {live.fecha} · {live.tasa ? 'Tasa aplicada ' + live.tasa : 'Falta tasa del día'}
            </span>
            {account?.admin && (
              <form
                className="flex gap-2"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  const n = Number(new FormData(ev.currentTarget).get('tasa'));
                  void guardar('tasa', { tasa: n }).catch(() => {});
                }}
              >
                <input
                  className="w-28 rounded bg-slate-800 p-2"
                  aria-label="Tasa USD en VES"
                  placeholder="Bs. por USD"
                  type="number"
                  step="0.000001"
                  min="0.000001"
                  name="tasa"
                  required
                />
                <button disabled={busy}>Registrar tasa</button>
              </form>
            )}
            {error && (
              <p role="alert" className="text-rose-300">
                {error}
              </p>
            )}
          </div>
        )}
        {currentUser.demo && (
          <p className="bg-amber-100 p-2 text-center text-sm text-amber-950">
            Demostración · Datos de ejemplo sin persistencia
          </p>
        )}
        {!currentUser.mustChangePassword && (
          <div className="flex items-center justify-end gap-3 border-b border-slate-300 px-4 py-2 dark:border-slate-700">
            {modeError && (
              <p role="alert" className="text-sm text-rose-500">
                {modeError}
              </p>
            )}
            <div
              role="group"
              aria-label="Modo de SD-BIZ"
              className="inline-flex rounded-full bg-slate-200 p-1 dark:bg-slate-800"
            >
              {(['lite', 'pro'] as const).map((option) => (
                <button
                  type="button"
                  key={option}
                  aria-pressed={mode === option}
                  disabled={modePending}
                  className={
                    'rounded-full px-4 py-1 text-sm font-bold ' +
                    (mode === option ? 'bg-blue-700 text-white' : 'text-slate-700 dark:text-slate-300')
                  }
                  onClick={() => void cambiarModo(option)}
                >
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
            setActiveTab={(tab) => {
              if (canView(tab)) setActiveTab(tab);
            }}
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
          />

          {/* Área Principal de Contenido */}
          <main key={sede?.id ?? 'demo'} className="flex-1 min-w-0 overflow-y-auto">
            <React.Suspense fallback={<p className="p-5">Cargando módulo…</p>}>
              {currentUser.mustChangePassword ? null : (
                <>
                  {account && live && (
                    <Operaciones tab={visibleTab} estado={live} guardar={guardar} account={account} />
                  )}
                  {currentUser.demo && visibleTab === 'dashboard' && (
                    <Dashboard
                      empresa={actual}
                      facturas={facturas}
                      tasaBCV={tasa}
                      onNavigateTab={(tab) => {
                        if (canView(tab)) setActiveTab(tab);
                      }}
                    />
                  )}

                  {(visibleTab === 'sales' || visibleTab === 'pos') &&
                    (!comunes.clientes.length || !comunes.productos.length) && (
                      <p className="p-4">Registra clientes y productos para emitir.</p>
                    )}
                  {visibleTab === 'sales' && (
                    <InvoiceScreen
                      key={mode}
                      {...comunes}
                      advanced={mode === 'pro'}
                      facturas={live?.facturas ?? facturas}
                      puedeEmitir={permitir('ventas')}
                      onEmitirFactura={handleNuevaFactura}
                    />
                  )}
                  {visibleTab === 'pos' && (!live || live.cajaAbierta) && (
                    <PosScreen
                      {...comunes}
                      puedeEmitir={permitir('pos')}
                      onCompletarVentaPOS={handleNuevaFactura}
                    />
                  )}
                  {visibleTab === 'inventory' && (
                    <div className={currentUser.demo ? '' : mode === 'lite' ? 'hidden' : 'hidden md:block'}>
                      <InventoryScreen
                        productos={comunes.productos}
                        almacenes={sede ? [sede] : almacenesVisibles}
                        kardex={
                          live?.kardex ??
                          kardex.filter((movimiento) =>
                            almacenesVisibles.some((almacen) => almacen.id === movimiento.almacenId),
                          )
                        }
                        tasaBCV={tasa}
                        onCrearProducto={(nuevo) => setProductos([nuevo, ...productos])}
                      />
                    </div>
                  )}

                  {currentUser.demo && visibleTab === 'purchases' && (
                    <PurchasesScreen empresa={actual} proveedores={proveedores} tasaBCV={tasa} />
                  )}

                  {currentUser.demo && visibleTab === 'clients' && <ClientsScreen empresa={actual} />}

                  {currentUser.demo && visibleTab === 'suppliers' && (
                    <SuppliersScreen
                      empresa={actual}
                      proveedores={proveedores}
                      tasaBCV={tasa}
                      onCrearProveedor={(nuevo) => setProveedores([nuevo, ...proveedores])}
                    />
                  )}

                  {currentUser.demo && visibleTab === 'fiscal' && (
                    <FiscalManager empresa={actual} facturasVenta={facturas} facturasCompra={[]} tasaBCV={tasa} />
                  )}

                  {currentUser.demo && visibleTab === 'finance' && (
                    <FinanceScreen empresa={actual} clientes={clientes} proveedores={proveedores} tasaBCV={tasa} />
                  )}

                  {visibleTab === 'accounting' && (
                    <AccountingScreen empresa={actual} asientos={live?.asientos ?? asientos} tasaBCV={tasa} />
                  )}

                  {currentUser.demo && visibleTab === 'reports' && (
                    <ReportsScreen empresa={actual} tasaBCV={tasa} />
                  )}

                  {visibleTab === 'users' && (
                    <UsersAndRolesScreen
                      almacenes={live?.sedes.filter((a) => a.empresaId === actual.id) ?? []}
                      empresa={actual}
                    />
                  )}

                  {visibleTab === 'settings' && (
                    <SettingsScreen
                      advanced={mode === 'pro'}
                      empresa={actual}
                      tasaBCV={tasa}
                      onUpdateEmpresa={async (emp) => {
                        if (live) await guardar('ajustes', emp);
                        else setEmpresaActiva(emp);
                      }}
                      account={account && live ? { ...account, company: live.sede.empresa } : account}
                      onAccountChange={(info) => {
                        setAccount(info);
                        setCurrentUser((user) => user && { ...user, nombre: info.profile.nombre_completo });
                      }}
                      onOpenChangePassword={() => setIsChangePasswordOpen(true)}
                    />
                  )}

                  {visibleTab === 'help' && <HelpCenter tasaBCV={tasaBCV.tasa} />}
                </>
              )}
            </React.Suspense>
          </main>
        </div>

        {/* Panel Lateral de Notificaciones (Drawer) */}
        {isNotificationsOpen && (
          <NotificationsDrawer
            items={live?.productos
              .filter((p) => p.tipoProducto === 'BIEN' && p.stockActual <= p.stockMinimo)
              .map((p) => ({
                id: p.id,
                tipo: 'INVENTARIO',
                titulo: p.nombre,
                mensaje: 'Existencia baja · ' + p.stockActual,
                fecha: live.fecha,
                leida: false,
                prioridad: 'ALTA',
              }))}
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            preferences={account?.profile.preferencias?.notifModulos}
          />
        )}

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
              void administration<SessionData>('session')
                .then(setAccount)
                .catch(() => handleLogout());
            }
          }}
        />
      </div>
    </React.Suspense>
  );
};

export default App;
