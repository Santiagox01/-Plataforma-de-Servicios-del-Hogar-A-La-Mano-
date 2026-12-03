import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import {
  actualizarDisponibilidadApi,
  recargarDocumentosProfesionalApi
} from '../../api/profesionalesApi';
import { listarNotificacionesApi, marcarNotificacionLeidaApi } from '../../api/notificacionesApi';
import { useAuth } from '../../context/AuthContext';
import {
  BadgeEstado,
  BarraNavegacionInferior,
  BotonPrimario,
  EncabezadoRol,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function PanelProfesionalScreen({ navigation }) {
  const { token, usuario, aviso, recargarPerfil, actualizarUsuarioLocal, cerrarSesion } = useAuth();
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function cargarTodo() {
    setCargando(true);
    setError(null);
    try {
      await recargarPerfil();
      const lista = await listarNotificacionesApi(token);
      setNotificaciones(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudo actualizar la información.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsub = navigation.addListener('focus', cargarTodo);
    return unsub;
  }, [navigation]);

  async function cambiarDisponibilidad(nuevoValor) {
    setError(null);
    try {
      const actualizado = await actualizarDisponibilidadApi(token, nuevoValor);
      actualizarUsuarioLocal(actualizado);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cambiar la disponibilidad.');
    }
  }

  async function reenviarDocumento() {
    setError(null);
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'application/pdf'],
      copyToCacheDirectory: true
    });
    if (res.canceled || !res.assets?.length) return;

    setCargando(true);
    try {
      const actualizado = await recargarDocumentosProfesionalApi(token, res.assets[0]);
      actualizarUsuarioLocal(actualizado);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar el documento.');
    } finally {
      setCargando(false);
    }
  }

  async function leerNotificacion(id) {
    await marcarNotificacionLeidaApi(token, id);
    setNotificaciones((prev) => prev.map((n) => (n.idNotificacion === id ? { ...n, leida: true } : n)));
  }

  const estado = usuario?.estadoVerificacion;

  return (
    <View style={estilos.pantalla}>
      <StatusBar style="dark" />
      <EncabezadoRol usuario={usuario} onCerrarSesion={cerrarSesion} subtitulo="Panel del Profesional" />

      <ScrollView
        contentContainerStyle={estilos.contenedor}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargarTodo} tintColor={COLORES.primario} />}
      >
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
        {aviso ? <TarjetaAviso tipo="alerta" titulo="Aviso de cuenta" mensaje={aviso} /> : null}

        {estado === 'PENDIENTE_VERIFICACION' ? (
          <TarjetaAviso
            tipo="alerta"
            titulo="Pendiente de verificación administrativa"
            mensaje="Tus documentos están en revisión. Aún no apareces en el catálogo ni puedes activarte como disponible."
          />
        ) : null}

        {estado === 'RECHAZADO' ? (
          <View style={estilos.tarjeta}>
            <TarjetaAviso
              tipo="error"
              titulo="Verificación rechazada"
              mensaje={`Motivo: ${usuario?.motivoRechazo || 'Documento inválido'}`}
            />
            <BotonPrimario titulo="Volver a cargar documento" icono="cloud-upload-outline" onPress={reenviarDocumento} cargando={cargando} />
          </View>
        ) : null}

        {estado === 'VERIFICADO' ? (
          <View style={estilos.tarjetaEstado}>
            <View style={estilos.filaEstado}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="shield-checkmark" size={20} color={COLORES.exito} />
                <Text style={estilos.tituloEstado}>Perfil Verificado</Text>
              </View>
              <BadgeEstado estado="VERIFICADO" />
            </View>

            <View style={estilos.filaSwitch}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.etiquetaSwitch}>Disponible para solicitudes</Text>
                <Text style={estilos.subSwitch}>
                  {usuario?.disponible ? 'Visible en búsquedas de Medellín' : 'Oculto temporalmente en búsquedas'}
                </Text>
              </View>
              <Switch
                value={Boolean(usuario?.disponible)}
                onValueChange={cambiarDisponibilidad}
                trackColor={{ false: '#CBD5E1', true: COLORES.exitoBorde }}
                thumbColor={usuario?.disponible ? COLORES.exito : '#F8FAFC'}
              />
            </View>
          </View>
        ) : null}

        <View style={estilos.gridAtajos}>
          <TouchableOpacity
            style={estilos.cardAtajo}
            onPress={() => navigation.navigate('MisSolicitudes')}
            activeOpacity={0.85}
          >
            <View style={[estilos.icoAtajo, { backgroundColor: COLORES.primarioSuave }]}>
              <Ionicons name="briefcase" size={22} color={COLORES.primario} />
            </View>
            <Text style={estilos.tituloAtajo}>Solicitudes</Text>
            <Text style={estilos.subAtajo}>Aceptar, chat y precio</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.cardAtajo}
            onPress={() => navigation.navigate('ConfigurarTarifas')}
            activeOpacity={0.85}
          >
            <View style={[estilos.icoAtajo, { backgroundColor: COLORES.exitoFondo }]}>
              <Ionicons name="pricetag" size={22} color={COLORES.exito} />
            </View>
            <Text style={estilos.tituloAtajo}>Mis Tarifas</Text>
            <Text style={estilos.subAtajo}>Base, mínimo y máximo</Text>
          </TouchableOpacity>
        </View>

        <View style={estilos.tarjeta}>
          <View style={estilos.filaNotifHead}>
            <Text style={estilos.tituloSeccion}>Notificaciones ({notificaciones.length})</Text>
            <TouchableOpacity onPress={cargarTodo}>
              <Ionicons name="refresh" size={18} color={COLORES.primario} />
            </TouchableOpacity>
          </View>
          {notificaciones.length === 0 ? (
            <Text style={estilos.vacio}>No tienes notificaciones nuevas todavía.</Text>
          ) : (
            notificaciones.map((n) => (
              <TouchableOpacity
                key={n.idNotificacion}
                style={[estilos.notif, !n.leida && estilos.notifNoLeida]}
                onPress={() => leerNotificacion(n.idNotificacion)}
                activeOpacity={0.8}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={estilos.notifTitulo}>{n.titulo}</Text>
                  {!n.leida ? <View style={estilos.puntoNoLeida} /> : null}
                </View>
                <Text style={estilos.notifMensaje}>{n.mensaje}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      <BarraNavegacionInferior rol="PROFESIONAL" activa="PanelProfesional" navigation={navigation} />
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
    paddingBottom: 24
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
  tarjetaEstado: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1.2,
    borderColor: COLORES.exitoBorde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  filaEstado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  tituloEstado: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  filaSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.md,
    padding: 12,
    gap: 10
  },
  etiquetaSwitch: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.texto
  },
  subSwitch: {
    fontSize: 12,
    color: COLORES.textoSecundario
  },
  gridAtajos: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  cardAtajo: {
    flex: 1,
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 15,
    ...SOMBRAS.tarjeta
  },
  icoAtajo: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  tituloAtajo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  subAtajo: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  filaNotifHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  tituloSeccion: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  vacio: {
    color: COLORES.textoSecundario,
    fontSize: 13
  },
  notif: {
    padding: 11,
    borderRadius: RADIOS.sm,
    backgroundColor: COLORES.superficie,
    marginBottom: 8
  },
  notifNoLeida: {
    backgroundColor: COLORES.primarioSuave,
    borderWidth: 1,
    borderColor: COLORES.primarioBorde
  },
  notifTitulo: {
    fontWeight: '800',
    fontSize: 13.5,
    color: COLORES.texto
  },
  puntoNoLeida: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORES.primario
  },
  notifMensaje: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    marginTop: 3
  }
});
