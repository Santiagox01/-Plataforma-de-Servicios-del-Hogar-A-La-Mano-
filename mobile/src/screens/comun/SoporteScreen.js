import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  crearCasoSoporteApi,
  listarMisCasosSoporteApi,
  listarReportesRecibidosApi
} from '../../api/moderacionApi';
import { useAuth } from '../../context/AuthContext';
import {
  BadgeEstado,
  BarraNavegacionInferior,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function SoporteScreen({ route, navigation }) {
  const { token, usuario } = useAuth();
  const idSolicitudInicial = route?.params?.idSolicitud ? String(route.params.idSolicitud) : '';
  const [casos, setCasos] = useState([]);
  const [reportesRecibidos, setReportesRecibidos] = useState([]);
  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idSolicitudTexto, setIdSolicitudTexto] = useState(idSolicitudInicial);
  const [cargando, setCargando] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null);

  async function cargar() {
    setError(null);
    setRefrescando(true);
    try {
      const [listaCasos, listaReportes] = await Promise.all([
        listarMisCasosSoporteApi(token),
        listarReportesRecibidosApi(token)
      ]);
      setCasos(listaCasos || []);
      setReportesRecibidos(listaReportes || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudieron cargar tus tickets de soporte.');
    } finally {
      setRefrescando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function enviar() {
    setError(null);
    setConfirmacion(null);
    setCargando(true);
    try {
      const creado = await crearCasoSoporteApi(token, {
        asunto,
        descripcion,
        idSolicitud: idSolicitudTexto.trim() ? Number(idSolicitudTexto) : null
      });
      setConfirmacion(`Ticket registrado con código único: ${creado.numeroCaso}`);
      setAsunto('');
      setDescripcion('');
      setCasos((prev) => [creado, ...prev]);
    } catch (e) {
      setError(e.mensaje || 'No se pudo enviar el caso a soporte.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenedor}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={cargar} tintColor={COLORES.primario} />}
      >
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
        {confirmacion ? <TarjetaAviso tipo="exito" titulo="Caso recibido" mensaje={confirmacion} /> : null}

        <View style={estilos.tarjeta}>
          <Text style={estilos.titulo}>Contactar soporte de A La Mano</Text>
          <CampoTexto
            etiqueta="Asunto"
            valor={asunto}
            onChangeText={setAsunto}
            placeholder="Ej. Duda con pago PayPal o cuenta"
            icono="help-circle-outline"
          />
          <CampoTexto
            etiqueta="ID de solicitud relacionada (opcional)"
            valor={idSolicitudTexto}
            onChangeText={setIdSolicitudTexto}
            placeholder="Ej. 3"
            keyboardType="numeric"
            icono="document-text-outline"
          />
          <CampoTexto
            etiqueta="Descripción del problema"
            valor={descripcion}
            onChangeText={setDescripcion}
            placeholder="Cuéntanos en qué podemos ayudarte..."
            multiline
          />
          <BotonPrimario titulo="Enviar ticket a soporte" icono="send" onPress={enviar} cargando={cargando} />
        </View>

        <Text style={estilos.tituloLista}>Mis tickets de soporte ({casos.length})</Text>
        {casos.length === 0 ? (
          <TarjetaAviso tipo="info" mensaje="No tienes casos de soporte creados todavía." />
        ) : (
          casos.map((c) => (
            <View key={c.idCaso} style={estilos.tarjeta}>
              <View style={estilos.fila}>
                <Text style={estilos.numero}>{c.numeroCaso}</Text>
                <BadgeEstado estado={c.estadoCaso} />
              </View>
              <Text style={estilos.asunto}>{c.asunto}</Text>
              <Text style={estilos.texto}>{c.descripcion}</Text>
              {c.respuestaAdmin ? (
                <View style={{ marginTop: 8 }}>
                  <TarjetaAviso tipo="exito" titulo="Respuesta de soporte" mensaje={c.respuestaAdmin} />
                </View>
              ) : null}
            </View>
          ))
        )}

        <Text style={estilos.tituloLista}>Reportes recibidos ({reportesRecibidos.length})</Text>
        {reportesRecibidos.length === 0 ? (
          <TarjetaAviso tipo="exito" mensaje="No registras reportes en tu contra." />
        ) : (
          reportesRecibidos.map((r) => (
            <View key={r.idReporte} style={estilos.tarjeta}>
              <View style={estilos.fila}>
                <Text style={estilos.numero}>Solicitud #{r.idSolicitud} • {r.nombreCategoria}</Text>
                <BadgeEstado estado={r.estadoReporte} />
              </View>
              <Text style={estilos.asunto}>{r.etiquetaMotivo}</Text>
              {r.accionTomada ? (
                <Text style={estilos.texto}>
                  Resolución: {r.accionTomada} — {r.justificacionResolucion}
                </Text>
              ) : (
                <Text style={estilos.texto}>En revisión por moderación (reportante confidencial).</Text>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <BarraNavegacionInferior rol={usuario?.rol} activa="Soporte" navigation={navigation} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo
  },
  contenedor: {
    padding: ESPACIADO.md,
    flexGrow: 1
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
  titulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 12
  },
  tituloLista: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 6,
    marginBottom: 8
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  numero: {
    fontWeight: '800',
    fontSize: 13,
    color: COLORES.primario
  },
  asunto: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORES.texto
  },
  texto: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    marginTop: 4
  }
});
