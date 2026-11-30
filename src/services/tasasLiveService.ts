// ============================================================================
// SD-BIZ-CONTROL — SERVICIO EN TIEMPO REAL: TASA BCV USD, BCV EURO Y BINANCE P2P
// Conexión directa a API venezolana pública (CORS habilitado)
// ============================================================================

export interface InfoTasa {
  moneda: string;
  nombre: string;
  fuente: string;
  promedio: number;
  fechaActualizacion: string;
}

export interface TasasEnVivo {
  bcvUSD: InfoTasa;
  bcvEUR: InfoTasa;
  binanceUSDT: InfoTasa;
  ultimaActualizacion: string;
  cargando: boolean;
  fuenteExterna: boolean;
}

export const TASAS_DEFAULT: TasasEnVivo = {
  bcvUSD: {
    moneda: 'USD',
    nombre: 'Dólar BCV',
    fuente: 'Banco Central de Venezuela',
    promedio: 928.5454,
    fechaActualizacion: new Date().toISOString()
  },
  bcvEUR: {
    moneda: 'EUR',
    nombre: 'Euro BCV',
    fuente: 'Banco Central de Venezuela',
    promedio: 1016.3022,
    fechaActualizacion: new Date().toISOString()
  },
  binanceUSDT: {
    moneda: 'USDT',
    nombre: 'Binance P2P',
    fuente: 'Binance P2P / Paralelo',
    promedio: 1067.4704,
    fechaActualizacion: new Date().toISOString()
  },
  ultimaActualizacion: new Date().toLocaleTimeString('es-VE'),
  cargando: false,
  fuenteExterna: false
};

export async function fetchTasasEnVivo(): Promise<TasasEnVivo> {
  try {
    // 1. Consultar Dólar Oficial BCV y Paralelo / Binance P2P
    const resDolares = await fetch('https://ve.dolarapi.com/v1/dolares', {
      headers: { 'Accept': 'application/json' }
    });
    
    let bcvUSD = TASAS_DEFAULT.bcvUSD;
    let binanceUSDT = TASAS_DEFAULT.binanceUSDT;

    if (resDolares.ok) {
      const dolaresData: any[] = await resDolares.json();
      const oficial = dolaresData.find((d: any) => d.fuente === 'oficial');
      const paralelo = dolaresData.find((d: any) => d.fuente === 'paralelo');

      if (oficial && oficial.promedio) {
        bcvUSD = {
          moneda: 'USD',
          nombre: 'Dólar BCV',
          fuente: 'Banco Central de Venezuela',
          promedio: Number(oficial.promedio),
          fechaActualizacion: oficial.fechaActualizacion || new Date().toISOString()
        };
      }

      if (paralelo && paralelo.promedio) {
        binanceUSDT = {
          moneda: 'USDT',
          nombre: 'Binance P2P',
          fuente: 'Binance P2P / Paralelo',
          promedio: Number(paralelo.promedio),
          fechaActualizacion: paralelo.fechaActualizacion || new Date().toISOString()
        };
      }
    }

    // 2. Consultar Euro Oficial BCV
    let bcvEUR = TASAS_DEFAULT.bcvEUR;
    try {
      const resEuro = await fetch('https://ve.dolarapi.com/v1/euros/oficial', {
        headers: { 'Accept': 'application/json' }
      });
      if (resEuro.ok) {
        const euroData = await resEuro.json();
        if (euroData && euroData.promedio) {
          bcvEUR = {
            moneda: 'EUR',
            nombre: 'Euro BCV',
            fuente: 'Banco Central de Venezuela',
            promedio: Number(euroData.promedio),
            fechaActualizacion: euroData.fechaActualizacion || new Date().toISOString()
          };
        }
      }
    } catch (e) {
      console.warn('No se pudo obtener el Euro en vivo, usando respaldo:', e);
    }

    return {
      bcvUSD,
      bcvEUR,
      binanceUSDT,
      ultimaActualizacion: new Date().toLocaleTimeString('es-VE'),
      cargando: false,
      fuenteExterna: true
    };
  } catch (error) {
    console.error('Error obteniendo tasas en vivo de la API:', error);
    return {
      ...TASAS_DEFAULT,
      cargando: false,
      fuenteExterna: false
    };
  }
}
