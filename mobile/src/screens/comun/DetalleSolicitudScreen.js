import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  aceptarSolicitudApi,
  confirmarPrecioFinalApi,
  obtenerDetalleSolicitudApi,
  rechazarPrecioFinalApi,
  rechazarSolicitudApi,
  registrarPrecioFinalApi
} from '../../api/solicitudesApi';
import { liberarCustodiaApi } from '../../api/pagosApi';
import { useAuth } from '../../context/AuthContext';
import {
  BadgeEstado,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const PASOS = ['Solicitada', 'Aceptada', 'Finalizada', 'En Custodia', 'Liberada'];

function obtenerPasoActual(solicitud) {
  if (!solicitud) return 0;
  if (solicitud.estadoPago === 'LIBERADO') return 4;
  if (solicitud.estadoSolicitud === 'PAGADA' || solicitud.estadoPago === 'RETENIDO') return 3;
  if (solicitud.estadoSolicitud === 'FINALIZADA') return 2;
  if (['ACEPTADA', 'EN_CAMINO', 'EN_PROGRESO'].includes(solicitud.estadoSolicitud)) return 1;
  return 0;
}

export default function DetalleSolicitudScreen({ route, navigation }) {
  const { token, usuario } = useAuth();
  const { idSolicitud } = route.params;
  const [solicitud, setSolicitud] = useState(null);
  const [sugerencias, setSugerencias] = useState([]);
  const [motivo, setMotivo] = useState('');
  const [precioFinalInput, setPrecioFinalInput] = useState('');
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  async function cargar() {
    setError(null);
    setCargando(true);
    try {
      const detalle = await obtenerDetalleSolicitudApi(token, idSolicitud);
      setSolicitud(detalle);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar la solicitud.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', cargar);
    return unsubscribe;
  }, [navigation, idSolicitud]);

  async function ejecutarAccion(fn) {
    setError(null);
    setProcesando(true);
    try {
      const resultado = await fn();
      setSolicitud(resultado);
    } catch (e) {
      setError(e.mensaje || 'No se pudo completar la acción.');
    } finally {
      setProcesando(false);
    }
  }

  async function manejarLiberacion() {
    setError(null);
    setProcesando(true);
    try {
      await liberarCustodiaApi(token, idSolicitud);
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No fue posible liberar la custodia.');
    } finally {
      setProcesando(false);
    }
  }

  async function manejarRechazo() {
    setError(null);
    setProcesando(true);
    try {
      const resp = await rechazarSolicitudApi(token, idSolicitud, motivo);
      setSolicitud(resp.solicitud);
      setSugerencias(resp.profesionalesSugeridos || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudo rechazar la solicitud.');
    } finally {
      setProcesando(false);
    }
  }

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  if (!solicitud) {
    return (
      <View style={estilos.contenedor}>
        <TarjetaAviso tipo="error" mensaje={error || 'Solicitud no encontrada.'} />
      </View>
    );
  }

  const esProfesional = usuario?.rol === 'PROFESIONAL';
  const esCliente = usuario?.rol === 'CLIENTE';
  const pasoActual = obtenerPasoActual(solicitud);

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      {/* Stepper visual de progreso */}
      <View style={estilos.stepperCard}>
        <View style={estilos.stepperRow}>
          {PASOS.map((nombrePaso, idx) => {
            const completado = idx <= pasoActual;
            return (
              <View key={nombrePaso} style={estilos.pasoItem}>
                <View style={[estilos.pasoCirculo, completado && estilos.pasoCirculoActivo]}>
                  {idx < pasoActual ? (
                    <Ionicons name="checkmark" size={12} color={COLORES.blanco} />
                  ) : (
                    <Text style={[estilos.pasoNum, completado && { color: COLORES.blanco }]}>{idx + 1}</Text>
                  )}
                </View>
                <Text style={[estilos.pasoLbl, completado && estilos.pasoLblActivo]} numberOfLines={1}>
                  {nombrePaso}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Detalle Principal */}
      <View style={estilos.tarjeta}>
        <View style={estilos.headerDetalle}>
          <Text style={estilos.titulo}>Solicitud #{solicitud.idSolicitud} • {solicitud.nombreCategoria}</Text>
          <BadgeEstado estado={solicitud.estadoSolicitud} />
        </View>

        <View style={estilos.metaGrid}>
          <Text style={estilos.texto}>Cliente: <Text style={estilos.textoFuerte}>{solicitud.nombreCliente}</Text></Text>
          <Text style={estilos.texto}>Profesional: <Text style={estilos.textoFuerte}>{solicitud.nombreProfesional}</Text></Text>
          <Text style={estilos.texto}>
            Modalidad: <Text style={estilos.textoFuerte}>{solicitud.esUrgente ? '⚡ Urgente (+30%)' : 'Estándar'}</Text>
          </Text>
        </View>

        <Text style={estilos.desc}>{solicitud.descripcion}</Text>

        <View style={estilos.precioBox}>
          <View>
            <Text style={estilos.precioLbl}>Precio estimado</Text>
            <Text style={estilos.precioVal}>${Number(solicitud.precioEstimado).toLocaleString('es-CO')} COP</Text>
          </View>
          {solicitud.precioFinal ? (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={estilos.precioLbl}>
                Final ({solicitud.precioFinalConfirmado ? 'Confirmado' : 'Por confirmar'})
              </Text>
              <Text style={[estilos.precioVal, { color: COLORES.exito }]}>
                ${Number(solicitud.precioFinal).toLocaleString('es-CO')} COP
              </Text>
            </View>
          ) : null}
        </View>

        {solicitud.motivoRechazo ? (
          <View style={{ marginTop: 10 }}>
            <TarjetaAviso tipo="alerta" titulo="Motivo del rechazo" mensaje={solicitud.motivoRechazo} />
          </View>
        ) : null}
      </View>

      {solicitud.urlsFotos?.length > 0 ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Fotografías adjuntas ({solicitud.urlsFotos.length})</Text>
          {solicitud.urlsFotos.map((url, idx) => (
            <BotonPrimario
              key={idx}
              titulo={`Ver fotografía #${idx + 1}`}
              icono="image-outline"
              variante="contorno"
              compacto
              onPress={() => Linking.openURL(url)}
            />
          ))}
        </View>
      ) : null}

      {solicitud.chatHabilitado ? (
        <BotonPrimario
          titulo="Abrir chat de coordinación en tiempo real"
          icono="chatbubble-ellipses"
          variante="secundario"
          onPress={() => navigation.navigate('Chat', { idSolicitud: solicitud.idSolicitud })}
        />
      ) : null}

      {esProfesional && solicitud.estadoSolicitud === 'PENDIENTE' ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Responder solicitud</Text>
          <BotonPrimario
            titulo="Aceptar solicitud"
            icono="checkmark-circle"
            variante="exito"
            onPress={() => ejecutarAccion(() => aceptarSolicitudApi(token, idSolicitud))}
            cargando={procesando}
          />
          <CampoTexto
            etiqueta="Motivo de rechazo (opcional)"
            valor={motivo}
            onChangeText={setMotivo}
            placeholder="Ej. Sin disponibilidad en ese horario"
          />
          <BotonPrimario
            titulo="Rechazar solicitud"
            icono="close-circle"
            variante="peligro"
            onPress={manejarRechazo}
            cargando={procesando}
          />
        </View>
      ) : null}

      {esProfesional && ['ACEPTADA', 'EN_CAMINO', 'EN_PROGRESO'].includes(solicitud.estadoSolicitud) && !solicitud.precioFinal ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Cerrar servicio y fijar valor acordado</Text>
          <CampoTexto
            etiqueta="Precio final acordado (COP)"
            valor={precioFinalInput}
            onChangeText={setPrecioFinalInput}
            keyboardType="numeric"
            placeholder="Ej. 58000"
            icono="cash-outline"
          />
          <BotonPrimario
            titulo="Registrar precio final"
            icono="checkmark-done"
            onPress={() => ejecutarAccion(() => registrarPrecioFinalApi(token, idSolicitud, precioFinalInput))}
            cargando={procesando}
          />
        </View>
      ) : null}

      {esCliente && solicitud.precioFinal && !solicitud.precioFinalConfirmado && solicitud.estadoSolicitud !== 'EN_DISPUTA' ? (
        <View style={estilos.tarjeta}>
          <TarjetaAviso
            tipo="info"
            titulo="Confirmación de precio final"
            mensaje={`El profesional registró $${Number(solicitud.precioFinal).toLocaleString('es-CO')} COP como precio final.`}
          />
          <BotonPrimario
            titulo="Confirmar precio final"
            icono="checkmark-circle"
            variante="exito"
            onPress={() => ejecutarAccion(() => confirmarPrecioFinalApi(token, idSolicitud))}
            cargando={procesando}
          />
          <CampoTexto
            etiqueta="Motivo si rechazas el precio"
            valor={motivo}
            onChangeText={setMotivo}
            placeholder="Describe la inconformidad para soporte"
          />
          <BotonPrimario
            titulo="Rechazar precio final (disputa)"
            variante="peligro"
            onPress={() => ejecutarAccion(() => rechazarPrecioFinalApi(token, idSolicitud, motivo))}
            cargando={procesando}
          />
        </View>
      ) : null}

      {solicitud.estadoPago ? (
        <TarjetaAviso
          tipo={solicitud.tieneReporteAbierto ? 'alerta' : 'paypal'}
          titulo={`Estado del pago: ${solicitud.estadoPago}`}
          mensaje={
            solicitud.tieneReporteAbierto
              ? 'Existe un reporte abierto asociado; la custodia sigue retenida hasta su resolución.'
              : 'Consulta tu comprobante digital COP/USD o administra la liberación.'
          }
        />
      ) : null}

      {esCliente && solicitud.puedePagar ? (
        <BotonPrimario
          titulo="Pagar en custodia con PayPal"
          icono="card"
          variante="paypal"
          onPress={() => navigation.navigate('PagoServicio', { idSolicitud: solicitud.idSolicitud })}
        />
      ) : null}

      {solicitud.idPago ? (
        <BotonPrimario
          titulo="Ver comprobante / estado del pago"
          icono="receipt-outline"
          variante="contorno"
          onPress={() => navigation.navigate('PagoServicio', { idSolicitud: solicitud.idSolicitud })}
        />
      ) : null}

      {esCliente && solicitud.estadoPago === 'RETENIDO' ? (
        <BotonPrimario
          titulo="Confirmar servicio recibido y liberar"
          icono="lock-open"
          variante="exito"
          onPress={manejarLiberacion}
          cargando={procesando}
        />
      ) : null}

      {esCliente && solicitud.puedeResenarse && !solicitud.yaResenada ? (
        <BotonPrimario
          titulo="Calificar servicio (Reseña)"
          icono="star"
          onPress={() => navigation.navigate('Resena', { idSolicitud: solicitud.idSolicitud })}
        />
      ) : null}

      {solicitud.yaResenada ? (
        <TarjetaAviso tipo="exito" mensaje="Ya enviaste tu calificación para este servicio." />
      ) : null}

      <View style={estilos.accionesSecundarias}>
        <TouchableOpacity
          style={estilos.btnSec}
          onPress={() =>
            navigation.navigate('ReportarUsuario', {
              idSolicitud: solicitud.idSolicitud,
              nombreContraparte: esCliente ? solicitud.nombreProfesional : solicitud.nombreCliente
            })
          }
        >
          <Ionicons name="flag-outline" size={16} color={COLORES.peligro} />
          <Text style={[estilos.btnSecTxt, { color: COLORES.peligro }]}>
            {esCliente ? 'Reportar profesional' : 'Reportar cliente'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={estilos.btnSec}
          onPress={() => navigation.navigate('Soporte', { idSolicitud: solicitud.idSolicitud })}
        >
          <Ionicons name="headset-outline" size={16} color={COLORES.textoSecundario} />
          <Text style={estilos.btnSecTxt}>Soporte</Text>
        </TouchableOpacity>
      </View>

      {sugerencias.length > 0 ? (
        <View style={[estilos.tarjeta, { marginTop: 12 }]}>
          <Text style={estilos.subtitulo}>Otros profesionales disponibles</Text>
          {sugerencias.map((sug) => (
            <TouchableOpacity
              key={sug.idProfesional}
              style={estilos.sugerencia}
              onPress={() => navigation.navigate('PerfilProfesional', { idProfesional: sug.idProfesional })}
            >
              <Text style={estilos.nombreSug}>{sug.nombre} • {sug.distanciaKm} km</Text>
              <Text style={estilos.texto}>{sug.ubicacion}</Text>
            </TouchableOpacity>
          ))}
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
  stepperCard: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: COLORES.borde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  pasoItem: {
    flex: 1,
    alignItems: 'center'
  },
  pasoCirculo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORES.superficie,
    borderWidth: 1.5,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center'
  },
  pasoCirculoActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  pasoNum: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.textoTenue
  },
  pasoLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORES.textoTenue,
    marginTop: 4
  },
  pasoLblActivo: {
    color: COLORES.primario,
    fontWeight: '800'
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
  headerDetalle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10
  },
  titulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto,
    flex: 1
  },
  subtitulo: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 8
  },
  metaGrid: {
    gap: 3,
    marginBottom: 10
  },
  texto: {
    fontSize: 13,
    color: COLORES.textoSecundario
  },
  textoFuerte: {
    fontWeight: '700',
    color: COLORES.texto
  },
  desc: {
    fontSize: 14,
    color: COLORES.texto,
    lineHeight: 20,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.sm,
    padding: 11,
    marginBottom: 12
  },
  precioBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    paddingTop: 10
  },
  precioLbl: {
    fontSize: 11.5,
    color: COLORES.textoSecundario
  },
  precioVal: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORES.texto
  },
  accionesSecundarias: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6
  },
  btnSec: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORES.tarjeta,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.md,
    paddingVertical: 11
  },
  btnSecTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.textoSecundario
  },
  sugerencia: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  nombreSug: {
    fontWeight: '700',
    color: COLORES.primario
  }
});
