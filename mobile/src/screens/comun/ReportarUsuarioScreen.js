import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { crearReporteApi, listarMotivosReporteApi } from '../../api/moderacionApi';
import { useAuth } from '../../context/AuthContext';
import { BotonPrimario, CampoTexto, TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function ReportarUsuarioScreen({ navigation, route }) {
  const { token } = useAuth();
  const { idSolicitud, nombreContraparte } = route.params;
  const [motivos, setMotivos] = useState([]);
  const [cargandoMotivos, setCargandoMotivos] = useState(true);
  const [motivoSeleccionado, setMotivoSeleccionado] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [reporteCreado, setReporteCreado] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setCargandoMotivos(true);
    listarMotivosReporteApi(token)
      .then((lista) => {
        setMotivos(lista || []);
        if (lista?.length) setMotivoSeleccionado(lista[0].codigo);
      })
      .catch((e) => setError(e.mensaje || 'No se pudieron cargar los motivos de reporte.'))
      .finally(() => setCargandoMotivos(false));
  }, [token]);

  async function enviar() {
    if (!motivoSeleccionado) {
      setError('Selecciona un motivo para continuar.');
      return;
    }
    setProcesando(true);
    setError(null);
    try {
      const resp = await crearReporteApi(token, {
        idSolicitud,
        motivo: motivoSeleccionado,
        descripcion: descripcion.trim()
      });
      setReporteCreado(resp);
    } catch (e) {
      setError(e.mensaje || 'No se pudo registrar el reporte.');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <TarjetaAviso
        tipo="alerta"
        titulo="Moderación y custodia PayPal"
        mensaje={`Reporte confidencial sobre ${nombreContraparte || 'la contraparte'} (Solicitud #${idSolicitud}). Si el pago está en estado RETENIDO, la liberación queda congelada hasta revisión administrativa.`}
      />

      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      {reporteCreado ? (
        <View style={estilos.tarjeta}>
          <View style={estilos.okHeader}>
            <Ionicons name="shield-checkmark" size={26} color={COLORES.exito} />
            <Text style={estilos.okTitulo}>Reporte #{reporteCreado.idReporte} registrado</Text>
          </View>
          <Text style={estilos.okTexto}>
            {reporteCreado.esPrioritario
              ? 'El caso fue clasificado como PRIORITARIO para atención rápida del equipo.'
              : 'Nuestro equipo administrativo revisará la evidencia y notificará la resolución.'}
          </Text>
          {reporteCreado.tienePagoRetenido ? (
            <TarjetaAviso
              tipo="paypal"
              titulo="Fondos protegidos en custodia"
              mensaje="El dinero permanece retenido hasta la decisión final del administrador."
            />
          ) : null}
          <BotonPrimario
            titulo="Volver a la solicitud"
            icono="arrow-back"
            variante="secundario"
            onPress={() => navigation.goBack()}
          />
        </View>
      ) : (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Selecciona el motivo del reporte</Text>
          {cargandoMotivos ? (
            <ActivityIndicator color={COLORES.primario} style={{ marginVertical: 16 }} />
          ) : (
            <View style={{ gap: 8, marginBottom: 14 }}>
              {motivos.map((m) => {
                const activo = motivoSeleccionado === m.codigo;
                return (
                  <TouchableOpacity
                    key={m.codigo}
                    activeOpacity={0.85}
                    style={[estilos.opcionMotivo, activo && estilos.opcionMotivoActiva]}
                    onPress={() => setMotivoSeleccionado(m.codigo)}
                  >
                    <Ionicons
                      name={activo ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={activo ? COLORES.primario : COLORES.textoTenue}
                    />
                    <Text style={[estilos.opcionTxt, activo && estilos.opcionTxtActiva]}>{m.etiqueta}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <CampoTexto
            etiqueta="Describe los hechos con detalle"
            icono="document-text-outline"
            valor={descripcion}
            onChangeText={setDescripcion}
            placeholder="Explica lo sucedido (fechas, acuerdos o inconvenientes)"
            multiline
          />

          <BotonPrimario
            titulo="Enviar reporte a moderación"
            icono="flag"
            variante="peligro"
            onPress={enviar}
            cargando={procesando}
          />
        </View>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: ESPACIADO.md,
    paddingBottom: 32,
    backgroundColor: COLORES.fondo
  },
  tarjeta: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  subtitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  opcionMotivo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.md,
    padding: 12
  },
  opcionMotivoActiva: {
    borderColor: COLORES.primario,
    backgroundColor: COLORES.primarioSuave
  },
  opcionTxt: {
    flex: 1,
    fontSize: 13.5,
    color: COLORES.texto,
    fontWeight: '500'
  },
  opcionTxtActiva: {
    fontWeight: '800',
    color: COLORES.primarioOscuro
  },
  okHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8
  },
  okTitulo: {
    fontSize: 16.5,
    fontWeight: '900',
    color: COLORES.texto
  },
  okTexto: {
    fontSize: 13.5,
    color: COLORES.textoSecundario,
    lineHeight: 20,
    marginBottom: 12
  }
});
