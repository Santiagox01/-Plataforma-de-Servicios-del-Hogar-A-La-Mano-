import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { consultarPerfilProfesionalApi } from '../../api/profesionalesApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BotonPrimario,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function PerfilProfesionalScreen({ route, navigation }) {
  const { token, usuario } = useAuth();
  const { idProfesional } = route.params;
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    consultarPerfilProfesionalApi(token, idProfesional)
      .then(setPerfil)
      .catch((e) => setError(e.mensaje || 'No se pudo cargar el perfil.'))
      .finally(() => setCargando(false));
  }, [idProfesional, token]);

  if (cargando) {
    return (
      <View style={estilos.centrado}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  if (error || !perfil) {
    return (
      <View style={estilos.contenedor}>
        <TarjetaAviso tipo="error" mensaje={error || 'Perfil no disponible.'} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <View style={estilos.heroCard}>
        <AvatarIniciales nombre={perfil.nombre} tamano={72} verificado />
        <Text style={estilos.nombre}>{perfil.nombre}</Text>
        <BadgeEstado estado="VERIFICADO" texto={perfil.selloVerificacion || 'Profesional Verificado'} />

        <View style={estilos.metaRow}>
          <View style={estilos.metaChip}>
            <Ionicons name="location-outline" size={14} color={COLORES.primario} />
            <Text style={estilos.metaTxt}>{perfil.ubicacion}</Text>
          </View>
          <View style={estilos.metaChip}>
            <Ionicons name="star" size={14} color="#F59E0B" />
            <Text style={estilos.metaTxt}>
              {Number(perfil.calificacionPromedio || 0).toFixed(1)} ({perfil.totalResenas} reseñas)
            </Text>
          </View>
        </View>
      </View>

      <View style={estilos.tarjeta}>
        <Text style={estilos.tituloSeccion}>Servicios y tarifas base</Text>
        {(perfil.servicios || []).map((s) => {
          const meta = obtenerMetaCategoria(s.nombreCategoria);
          return (
            <View key={s.idServicio} style={estilos.filaServicio}>
              <View style={[estilos.icoServicio, { backgroundColor: meta.fondo }]}>
                <Ionicons name={meta.icono} size={18} color={meta.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.categoria}>{s.nombreCategoria}</Text>
                <Text style={estilos.subServicio}>Servicio verificado en plataforma</Text>
              </View>
              <Text style={estilos.tarifa}>
                {s.tarifaBase ? `$${Number(s.tarifaBase).toLocaleString('es-CO')}` : 'A convenir'}
              </Text>
            </View>
          );
        })}
      </View>

      {usuario?.rol === 'CLIENTE' && perfil.servicios?.length > 0 ? (
        <BotonPrimario
          titulo="Solicitar servicio con este profesional"
          icono="calendar-outline"
          onPress={() =>
            navigation.navigate('CrearSolicitud', {
              idProfesional: perfil.idProfesional,
              nombreProfesional: perfil.nombre,
              servicios: perfil.servicios
            })
          }
        />
      ) : null}

      <View style={[estilos.tarjeta, { marginTop: 10 }]}>
        <Text style={estilos.tituloSeccion}>Reseñas de clientes ({perfil.ultimosComentarios?.length || 0})</Text>
        {perfil.ultimosComentarios?.length ? (
          perfil.ultimosComentarios.map((c, idx) => (
            <View key={idx} style={estilos.comentario}>
              <View style={estilos.filaAutor}>
                <Text style={estilos.autorComentario}>{c.autor}</Text>
                <View style={estilos.ratingChip}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={estilos.ratingTxt}>{c.estrellas}</Text>
                </View>
              </View>
              <Text style={estilos.textoComentario}>{c.comentario || 'Sin comentario adicional.'}</Text>
            </View>
          ))
        ) : (
          <Text style={estilos.subtitulo}>Aún no hay reseñas registradas para este profesional.</Text>
        )}
      </View>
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
    flexGrow: 1
  },
  heroCard: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORES.borde,
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  nombre: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORES.texto
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  metaTxt: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORES.texto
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
  tituloSeccion: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  filaServicio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  icoServicio: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoria: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.texto
  },
  subServicio: {
    fontSize: 11.5,
    color: COLORES.textoSecundario
  },
  tarifa: {
    color: COLORES.primario,
    fontWeight: '900',
    fontSize: 15
  },
  subtitulo: {
    color: COLORES.textoSecundario,
    fontSize: 13
  },
  comentario: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  filaAutor: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  autorComentario: {
    fontWeight: '800',
    fontSize: 13.5,
    color: COLORES.texto
  },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORES.alertaFondo,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2
  },
  ratingTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORES.alerta
  },
  textoComentario: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    marginTop: 4
  }
});
