import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { listarProfesionalesPendientesApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BarraNavegacionInferior,
  EncabezadoRol,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function PendientesVerificacionScreen({ navigation }) {
  const { token, usuario, cerrarSesion } = useAuth();
  const [pendientes, setPendientes] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarProfesionalesPendientesApi(token);
      setPendientes(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar la cola de verificación.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsub = navigation.addListener('focus', cargar);
    return unsub;
  }, [navigation]);

  return (
    <View style={estilos.pantalla}>
      <StatusBar style="dark" />
      <EncabezadoRol
        usuario={usuario}
        onCerrarSesion={cerrarSesion}
        subtitulo="Consola Admin • Verificación de identidad"
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={estilos.contenedor}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} tintColor={COLORES.primario} />}
      >
        <View style={estilos.filaAccesos}>
          <View style={[estilos.tileAcceso, estilos.tileActivo]}>
            <View style={estilos.tileIconoWrap}>
              <Ionicons name="shield-checkmark" size={18} color={COLORES.primario} />
            </View>
            <Text style={estilos.tileNumero}>{pendientes.length}</Text>
            <Text style={estilos.tileLabel}>Pendientes</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={estilos.tileAcceso}
            onPress={() => navigation.navigate('ColaReportes')}
          >
            <View style={[estilos.tileIconoWrap, { backgroundColor: COLORES.peligroFondo }]}>
              <Ionicons name="flag" size={18} color={COLORES.peligro} />
            </View>
            <Text style={estilos.tileTituloAccion}>Reportes</Text>
            <Text style={estilos.tileLabel}>Disputas y SLA</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={estilos.tileAcceso}
            onPress={() => navigation.navigate('BandejaSoporteAdmin')}
          >
            <View style={[estilos.tileIconoWrap, { backgroundColor: COLORES.indigoFondo }]}>
              <Ionicons name="headset" size={18} color={COLORES.indigo} />
            </View>
            <Text style={estilos.tileTituloAccion}>Soporte</Text>
            <Text style={estilos.tileLabel}>Casos PQRS</Text>
          </TouchableOpacity>
        </View>

        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        <View style={estilos.filaTituloSeccion}>
          <Text style={estilos.seccionTitulo}>Solicitudes de ingreso ({pendientes.length})</Text>
          <Text style={estilos.seccionSub}>Toca un perfil para revisar documentos en Supabase</Text>
        </View>

        {pendientes.length === 0 ? (
          <View style={estilos.vacioCard}>
            <View style={estilos.vacioIcono}>
              <Ionicons name="checkmark-done-circle" size={32} color={COLORES.exito} />
            </View>
            <Text style={estilos.vacioTitulo}>Cola al día</Text>
            <Text style={estilos.vacioSub}>No hay profesionales pendientes de verificación documental.</Text>
          </View>
        ) : (
          pendientes.map((item) => (
            <TouchableOpacity
              key={item.idProfesional}
              activeOpacity={0.86}
              style={estilos.tarjeta}
              onPress={() => navigation.navigate('DetalleVerificacion', { profesional: item })}
            >
              <View style={estilos.filaHeader}>
                <AvatarIniciales nombre={item.nombre} tamano={48} />
                <View style={{ flex: 1 }}>
                  <Text style={estilos.nombre} numberOfLines={1}>{item.nombre}</Text>
                  <Text style={estilos.metaTxt} numberOfLines={1}>
                    {item.correo} • {item.celular}
                  </Text>
                </View>
                <BadgeEstado estado={item.estadoVerificacion || 'PENDIENTE_VERIFICACION'} texto="Pendiente" />
              </View>

              <View style={estilos.filaUbicacion}>
                <Ionicons name="location-outline" size={14} color={COLORES.textoSecundario} />
                <Text style={estilos.ubicacionTxt} numberOfLines={1}>{item.ubicacion}</Text>
                <View style={estilos.certPill}>
                  <Ionicons name="document-attach-outline" size={13} color={COLORES.paypalOscuro} />
                  <Text style={estilos.certPillTxt}>
                    1 ID + {item.cantidadCertificaciones || 0} cert.
                  </Text>
                </View>
              </View>

              {item.categorias?.length > 0 ? (
                <View style={estilos.filaCats}>
                  {item.categorias.map((cat, idx) => {
                    const meta = obtenerMetaCategoria(cat);
                    return (
                      <View key={`${cat}-${idx}`} style={[estilos.catChip, { backgroundColor: meta.fondo }]}>
                        <Ionicons name={meta.icono} size={13} color={meta.color} />
                        <Text style={[estilos.catChipTxt, { color: meta.color }]}>{cat}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              <View style={estilos.footerCard}>
                <Text style={estilos.footerFecha}>
                  Registro: {item.fechaRegistro ? String(item.fechaRegistro).slice(0, 10) : 'Reciente'}
                </Text>
                <View style={estilos.footerAccion}>
                  <Text style={estilos.footerAccionTxt}>Revisar expediente</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORES.primario} />
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <BarraNavegacionInferior
        rol="ADMINISTRADOR"
        activa="PendientesVerificacion"
        navigation={navigation}
      />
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
    paddingBottom: 28
  },
  filaAccesos: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  tileAcceso: {
    flex: 1,
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  tileActivo: {
    borderColor: COLORES.primarioBorde,
    backgroundColor: '#FFF9FA'
  },
  tileIconoWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORES.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  tileNumero: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORES.texto
  },
  tileTituloAccion: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 2
  },
  tileLabel: {
    fontSize: 11,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  filaTituloSeccion: {
    marginBottom: 10
  },
  seccionTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto
  },
  seccionSub: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  vacioCard: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  vacioIcono: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORES.exitoFondo,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  vacioTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto
  },
  vacioSub: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    textAlign: 'center',
    marginTop: 4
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
  filaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  nombre: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORES.texto
  },
  metaTxt: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  filaUbicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10
  },
  ubicacionTxt: {
    flex: 1,
    fontSize: 12.5,
    color: COLORES.textoSecundario
  },
  certPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.paypalSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  certPillTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORES.paypalOscuro
  },
  filaCats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  catChipTxt: {
    fontSize: 11.5,
    fontWeight: '700'
  },
  footerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  },
  footerFecha: {
    fontSize: 11.5,
    color: COLORES.textoTenue
  },
  footerAccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  footerAccionTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORES.primario
  }
});
