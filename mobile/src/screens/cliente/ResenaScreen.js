import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { crearResenaApi } from '../../api/solicitudesApi';
import { useAuth } from '../../context/AuthContext';
import { BotonPrimario, CampoTexto, TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const ETIQUETAS_ESTRELLAS = {
  1: 'Muy deficiente',
  2: 'Regular',
  3: 'Buen trabajo',
  4: 'Muy buen servicio',
  5: '¡Excelente experiencia!'
};

export default function ResenaScreen({ navigation, route }) {
  const { token } = useAuth();
  const { idSolicitud } = route.params;
  const [estrellas, setEstrellas] = useState(5);
  const [comentario, setComentario] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function enviar() {
    setCargando(true);
    setError(null);
    try {
      await crearResenaApi(token, idSolicitud, {
        estrellas,
        comentario: comentario.trim()
      });
      Alert.alert('¡Gracias por tu reseña!', 'Tu calificación ya contribuye a la reputación del profesional.');
      navigation.goBack();
    } catch (e) {
      setError(e.mensaje || 'No se pudo enviar la calificación.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      <View style={estilos.tarjeta}>
        <View style={estilos.badgeServicio}>
          <Ionicons name="sparkles" size={14} color={COLORES.primario} />
          <Text style={estilos.badgeServicioTxt}>Servicio #{idSolicitud}</Text>
        </View>

        <Text style={estilos.titulo}>¿Cómo te fue con el profesional?</Text>
        <Text style={estilos.subtitulo}>Toca una estrella para calificar la puntualidad y calidad del servicio.</Text>

        <View style={estilos.filaEstrellas}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity
              key={n}
              activeOpacity={0.75}
              style={estilos.btnEstrella}
              onPress={() => setEstrellas(n)}
            >
              <Ionicons
                name={n <= estrellas ? 'star' : 'star-outline'}
                size={38}
                color={n <= estrellas ? '#F59E0B' : COLORES.textoTenue}
              />
            </TouchableOpacity>
          ))}
        </View>

        <View style={estilos.pillCalificacion}>
          <Text style={estilos.pillCalificacionTxt}>
            {estrellas}/5 • {ETIQUETAS_ESTRELLAS[estrellas]}
          </Text>
        </View>

        <CampoTexto
          etiqueta="Comentario público (opcional)"
          icono="chatbox-outline"
          valor={comentario}
          onChangeText={setComentario}
          placeholder="Cuéntale a otros clientes qué tal fue tu experiencia..."
          multiline
        />

        <BotonPrimario
          titulo="Publicar calificación"
          icono="send"
          onPress={enviar}
          cargando={cargando}
        />
      </View>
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
    padding: ESPACIADO.lg,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  badgeServicio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'center',
    backgroundColor: COLORES.primarioSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 12
  },
  badgeServicioTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORES.primario
  },
  titulo: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORES.texto,
    textAlign: 'center'
  },
  subtitulo: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19
  },
  filaEstrellas: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
    marginBottom: 12
  },
  btnEstrella: {
    padding: 4
  },
  pillCalificacion: {
    alignSelf: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: RADIOS.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 18
  },
  pillCalificacionTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B45309'
  }
});
