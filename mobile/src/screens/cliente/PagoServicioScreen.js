import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import {
  cancelarPagoExternoApi,
  confirmarPagoExternoApi,
  iniciarPagoExternoApi,
  liberarCustodiaApi,
  listarMetodosPagoApi,
  obtenerResumenPagoApi,
  pagarSolicitudApi
} from '../../api/pagosApi';
import { useAuth } from '../../context/AuthContext';
import { BadgeEstado, BotonPrimario, TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

WebBrowser.maybeCompleteAuthSession();

/**
 * Normaliza la URL de retorno de Expo (--tunnel genera exps:// o https://;
 * el backend acepta exclusivamente alamano:// o exp:// para volver directo a la app).
 */
function construirRedirectPayPal() {
  const raw = Linking.createURL('paypal-retorno');
  if (raw.startsWith('exps://')) {
    return raw.replace(/^exps:\/\//, 'exp://');
  }
  if (raw.startsWith('https://') || raw.startsWith('http://')) {
    return raw.replace(/^https?:\/\//, 'exp://');
  }
  return raw;
}

export default function PagoServicioScreen({ route, navigation }) {
  const { token, usuario } = useAuth();
  const { idSolicitud } = route.params;
  const [resumen, setResumen] = useState(null);
  const [metodos, setMetodos] = useState([]);
  const [idMetodoSeleccionado, setIdMetodoSeleccionado] = useState(null);
  const [pagoRespuesta, setPagoRespuesta] = useState(null);
  const [avisoInfo, setAvisoInfo] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  async function cargar() {
    setError(null);
    setCargando(true);
    try {
      const res = await obtenerResumenPagoApi(token, idSolicitud);
      setResumen(res);
      setPagoRespuesta(res?.pagoActual || null);
      if (usuario?.rol === 'CLIENTE' && !res?.requiereAprobacionExterna) {
        const lista = await listarMetodosPagoApi(token);
        const soloTarjetas = (lista || []).filter((m) => m.tipo !== 'PAYPAL');
        setMetodos(soloTarjetas);
        if (soloTarjetas.length && !idMetodoSeleccionado) {
          setIdMetodoSeleccionado(soloTarjetas[0].idMetodoPago);
        }
      }
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar el detalle del pago.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', cargar);
    return unsubscribe;
  }, [navigation, idSolicitud]);

  async function abrirYAprobarPayPal(urlAprobacion, idOrdenExterna, redirectUrl) {
    const sesion = await WebBrowser.openAuthSessionAsync(urlAprobacion, redirectUrl);

    if (sesion.type === 'success' && sesion.url) {
      const parsed = Linking.parse(sesion.url);
      const estado = parsed?.queryParams?.estado;
      const orderId = parsed?.queryParams?.orderId || idOrdenExterna;
      if (estado === 'cancelado') {
        await cancelarPagoExternoApi(token, idSolicitud);
        setAvisoInfo('Cancelaste la aprobación en PayPal. Puedes volver a intentarlo cuando desees.');
        await cargar();
        return;
      }
      const confirmado = await confirmarPagoExternoApi(token, idSolicitud, orderId);
      setPagoRespuesta(confirmado);
      await cargar();
      return;
    }

    try {
      const confirmado = await confirmarPagoExternoApi(token, idSolicitud, idOrdenExterna);
      setPagoRespuesta(confirmado);
    } catch (errConfirm) {
      setAvisoInfo(
        (errConfirm?.mensaje || 'Aprobación aún pendiente en PayPal.') +
        ' Si ya aprobaste en el navegador, toca "Ya aprobé en PayPal — Confirmar".'
      );
    }
    await cargar();
  }

  async function confirmarPagoSimulado() {
    if (!idMetodoSeleccionado) {
      setError('Selecciona o registra un método de pago primero.');
      return;
    }
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      const pago = await pagarSolicitudApi(token, idSolicitud, idMetodoSeleccionado);
      setPagoRespuesta(pago);
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No se pudo procesar el pago.');
    } finally {
      setProcesando(false);
    }
  }

  async function pagarConPayPal() {
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      const redirectUrl = construirRedirectPayPal();
      const inicio = await iniciarPagoExternoApi(token, idSolicitud, redirectUrl);
      await abrirYAprobarPayPal(inicio.urlAprobacion, inicio.idOrdenExterna, redirectUrl);
    } catch (e) {
      setError(e.mensaje || 'No se pudo completar el pago con PayPal.');
    } finally {
      setProcesando(false);
    }
  }

  async function reabrirPayPalPendiente() {
    if (!pagoRespuesta?.urlAprobacion) return;
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      const redirectUrl = construirRedirectPayPal();
      await abrirYAprobarPayPal(pagoRespuesta.urlAprobacion, pagoRespuesta.referenciaOrdenExterna, redirectUrl);
    } catch (e) {
      setError(e.mensaje || 'No fue posible abrir PayPal.');
    } finally {
      setProcesando(false);
    }
  }

  async function confirmarPendientePayPal() {
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      const confirmado = await confirmarPagoExternoApi(
        token,
        idSolicitud,
        pagoRespuesta?.referenciaOrdenExterna || null
      );
      setPagoRespuesta(confirmado);
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'PayPal aún no reporta la orden como aprobada.');
    } finally {
      setProcesando(false);
    }
  }

  async function cancelarPendientePayPal() {
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      await cancelarPagoExternoApi(token, idSolicitud);
      setAvisoInfo('Intento de pago en PayPal cancelado. Puedes iniciar uno nuevo.');
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No se pudo cancelar el intento de pago.');
    } finally {
      setProcesando(false);
    }
  }

  async function liberarCustodia() {
    setError(null);
    setAvisoInfo(null);
    setProcesando(true);
    try {
      const liberado = await liberarCustodiaApi(token, idSolicitud);
      setPagoRespuesta(liberado);
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No fue posible liberar la custodia.');
    } finally {
      setProcesando(false);
    }
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.paypal} />
      </View>
    );
  }

  const comprobante = pagoRespuesta?.comprobante;

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
      {avisoInfo ? <TarjetaAviso tipo="alerta" mensaje={avisoInfo} /> : null}

      {resumen ? (
        <View style={estilos.tarjeta}>
          <View style={estilos.headerResumen}>
            <View style={estilos.icoEscudo}>
              <Ionicons name="shield-checkmark" size={20} color={COLORES.paypal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.titulo}>Checkout Protegido • Solicitud #{resumen.idSolicitud}</Text>
              <Text style={estilos.subResumen}>
                Pasarela: {(resumen.pasarelaActiva || 'paypal').toUpperCase()}
              </Text>
            </View>
            <BadgeEstado estado={pagoRespuesta?.estadoPago || resumen.estadoSolicitud} />
          </View>

          {resumen.montoServicio ? (
            <>
              <View style={estilos.linea}>
                <Text style={estilos.texto}>Precio final del servicio</Text>
                <Text style={estilos.valor}>${Number(resumen.montoServicio).toLocaleString('es-CO')} COP</Text>
              </View>
              <View style={estilos.linea}>
                <Text style={estilos.texto}>Garantía fija A La Mano</Text>
                <Text style={estilos.valor}>${Number(resumen.tasaGarantia).toLocaleString('es-CO')} COP</Text>
              </View>
              <View style={[estilos.linea, estilos.lineaTotal]}>
                <Text style={estilos.totalLabel}>Total a pagar en custodia</Text>
                <Text style={estilos.totalValor}>${Number(resumen.totalAPagar).toLocaleString('es-CO')} COP</Text>
              </View>

              {resumen.montoUsd ? (
                <View style={estilos.cajaUsd}>
                  <View style={estilos.filaUsdTop}>
                    <Ionicons name="logo-usd" size={16} color={COLORES.paypalOscuro} />
                    <Text style={estilos.textoUsd}>
                      Equivalente PayPal Sandbox: ${Number(resumen.montoUsd).toFixed(2)} USD
                    </Text>
                  </View>
                  <Text style={estilos.detalleUsd}>
                    Conversión oficial del servidor: 1 USD = ${Number(resumen.tasaCambioUsd).toLocaleString('es-CO')} COP
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <TarjetaAviso tipo="alerta" mensaje="Aún no hay un precio final confirmado para esta solicitud." />
          )}
        </View>
      ) : null}

      {pagoRespuesta?.estadoPago === 'RECHAZADO' ? (
        <TarjetaAviso
          tipo="error"
          titulo="Pago rechazado por la pasarela"
          mensaje={`${pagoRespuesta.motivoRechazo} Puedes intentar nuevamente.`}
        />
      ) : null}

      {pagoRespuesta?.estadoPago === 'CANCELADO' ? (
        <TarjetaAviso
          tipo="alerta"
          titulo="Intento anterior cancelado"
          mensaje={pagoRespuesta.motivoRechazo || 'Cancelaste el intento anterior en PayPal. Puedes iniciar uno nuevo.'}
        />
      ) : null}

      {usuario?.rol === 'CLIENTE' && resumen?.puedePagar && resumen?.requiereAprobacionExterna ? (
        <View style={estilos.tarjetaPayPal}>
          <View style={estilos.paypalCab}>
            <Ionicons name="lock-closed" size={18} color={COLORES.paypal} />
            <Text style={estilos.paypalTitulo}>Autorización PayPal Sandbox (Custodia)</Text>
          </View>
          <Text style={estilos.paypalDesc}>
            Tu dinero queda retenido con autorización (`AUTHORIZE`) hasta que confirmes que el técnico cumplió el servicio. Jamás guardamos tarjetas ni CVV.
          </Text>

          {pagoRespuesta?.estadoPago === 'PENDIENTE_APROBACION' ? (
            <>
              <TarjetaAviso
                tipo="paypal"
                titulo={`Orden pendiente: ${pagoRespuesta.referenciaOrdenExterna || ''}`}
                mensaje="Aprueba la orden en el navegador PayPal Sandbox y luego confirma aquí."
              />
              {pagoRespuesta?.urlAprobacion ? (
                <BotonPrimario
                  titulo="Abrir PayPal Sandbox de nuevo"
                  icono="open-outline"
                  variante="paypal"
                  onPress={reabrirPayPalPendiente}
                  cargando={procesando}
                />
              ) : null}
              <BotonPrimario
                titulo="Ya aprobé en PayPal — Confirmar"
                icono="checkmark-circle"
                variante="exito"
                onPress={confirmarPendientePayPal}
                cargando={procesando}
              />
              <BotonPrimario
                titulo="Cancelar intento actual"
                icono="close-circle-outline"
                variante="contorno"
                onPress={cancelarPendientePayPal}
                cargando={procesando}
              />
            </>
          ) : (
            <BotonPrimario
              titulo="Pagar en custodia con PayPal"
              icono="card"
              variante="paypal"
              onPress={pagarConPayPal}
              cargando={procesando}
            />
          )}
        </View>
      ) : null}

      {usuario?.rol === 'CLIENTE' && resumen?.puedePagar && !resumen?.requiereAprobacionExterna ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.titulo}>Selecciona tu método de pago</Text>
          {metodos.length === 0 ? (
            <TarjetaAviso tipo="alerta" mensaje="No tienes tarjetas registradas todavía." />
          ) : (
            metodos.map((m) => {
              const activo = idMetodoSeleccionado === m.idMetodoPago;
              return (
                <TouchableOpacity
                  key={m.idMetodoPago}
                  style={[estilos.opcionMetodo, activo && estilos.opcionActiva]}
                  onPress={() => setIdMetodoSeleccionado(m.idMetodoPago)}
                >
                  <Text style={estilos.resumenMetodo}>{m.resumen}</Text>
                  <Text style={estilos.texto}>{m.titular} • Vence {m.mesVencimiento}/{m.anioVencimiento}</Text>
                </TouchableOpacity>
              );
            })
          )}
          <BotonPrimario
            titulo="Administrar / agregar tarjetas"
            variante="contorno"
            onPress={() => navigation.navigate('MetodosPago')}
          />
          {metodos.length > 0 ? (
            <BotonPrimario
              titulo="Pagar con custodia"
              variante="exito"
              onPress={confirmarPagoSimulado}
              cargando={procesando}
            />
          ) : null}
        </View>
      ) : null}

      {usuario?.rol === 'CLIENTE' && pagoRespuesta?.estadoPago === 'RETENIDO' ? (
        <View style={estilos.tarjeta}>
          {resumen?.tieneReporteAbierto ? (
            <TarjetaAviso
              tipo="alerta"
              titulo="Fondos retenidos por moderación"
              mensaje="Existe un reporte o disputa abierta sobre esta solicitud. El dinero seguirá en custodia hasta su resolución."
            />
          ) : (
            <TarjetaAviso
              tipo="exito"
              titulo="Dinero protegido en custodia"
              mensaje="Cuando el técnico finalice a satisfacción, confirma abajo para liberar los fondos en PayPal."
            />
          )}
          <BotonPrimario
            titulo="Confirmar servicio recibido y liberar"
            icono="lock-open"
            variante="exito"
            onPress={liberarCustodia}
            cargando={procesando}
          />
        </View>
      ) : null}

      {comprobante ? (
        <View style={estilos.cardComprobante}>
          <View style={estilos.compHead}>
            <Ionicons name="receipt-outline" size={20} color={COLORES.primario} />
            <Text style={estilos.compTitulo}>Comprobante Digital</Text>
            <BadgeEstado estado={comprobante.estadoPago} />
          </View>

          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>N° Comprobante</Text>
            <Text style={estilos.compVal}>{comprobante.numeroComprobante}</Text>
          </View>
          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>Pasarela</Text>
            <Text style={estilos.compVal}>{(comprobante.pasarela || 'paypal').toUpperCase()}</Text>
          </View>
          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>Ref. Autorización</Text>
            <Text style={estilos.compVal}>{comprobante.referenciaPasarela}</Text>
          </View>
          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>Profesional</Text>
            <Text style={estilos.compVal}>{comprobante.nombreProfesional}</Text>
          </View>
          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>Categoría</Text>
            <Text style={estilos.compVal}>{comprobante.nombreCategoria}</Text>
          </View>
          <View style={estilos.compFila}>
            <Text style={estilos.compLbl}>Total Pagado (COP)</Text>
            <Text style={[estilos.compVal, { color: COLORES.primario }]}>
              ${Number(comprobante.totalPagado).toLocaleString('es-CO')} COP
            </Text>
          </View>
          {comprobante.montoUsd ? (
            <View style={estilos.compFila}>
              <Text style={estilos.compLbl}>Cobrado PayPal (USD)</Text>
              <Text style={[estilos.compVal, { color: COLORES.paypalOscuro }]}>
                ${Number(comprobante.montoUsd).toFixed(2)} USD
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  centrado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORES.fondo
  },
  contenedor: {
    padding: ESPACIADO.md,
    backgroundColor: COLORES.fondo,
    paddingBottom: 28
  },
  tarjeta: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  headerResumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12
  },
  icoEscudo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORES.paypalSuave,
    alignItems: 'center',
    justifyContent: 'center'
  },
  titulo: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORES.texto
  },
  subResumen: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORES.paypal
  },
  texto: {
    fontSize: 13.5,
    color: COLORES.textoSecundario
  },
  valor: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORES.texto
  },
  linea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 7
  },
  lineaTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    paddingTop: 10,
    marginTop: 10
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  totalValor: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORES.primario
  },
  cajaUsd: {
    marginTop: 12,
    backgroundColor: COLORES.paypalSuave,
    borderWidth: 1,
    borderColor: COLORES.paypalBorde,
    borderRadius: RADIOS.md,
    padding: 12
  },
  filaUsdTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  textoUsd: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.paypalOscuro
  },
  detalleUsd: {
    fontSize: 12,
    color: COLORES.paypal,
    marginTop: 3
  },
  tarjetaPayPal: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1.5,
    borderColor: COLORES.paypalBorde,
    marginBottom: 12,
    ...SOMBRAS.elevada
  },
  paypalCab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6
  },
  paypalTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.paypalOscuro
  },
  paypalDesc: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    lineHeight: 18,
    marginBottom: 10
  },
  opcionMetodo: {
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8
  },
  opcionActiva: {
    borderColor: COLORES.primario,
    backgroundColor: COLORES.primarioSuave
  },
  resumenMetodo: {
    fontWeight: '700',
    color: COLORES.texto
  },
  cardComprobante: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  compHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  compTitulo: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  compFila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5
  },
  compLbl: {
    fontSize: 12.5,
    color: COLORES.textoSecundario
  },
  compVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORES.texto,
    maxWidth: '58%',
    textAlign: 'right'
  }
});
