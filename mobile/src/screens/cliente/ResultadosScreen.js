import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { buscarProfesionalesApi } from '../../api/profesionalesApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BotonPrimario,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function ResultadosScreen({ route, navigation }) {
  const { token } = useAuth();
  const { resultado: resultadoInicial, categoria, latitud, longitud } = route.params;
  const [datos, setDatos] = useState(resultadoInicial);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function ampliarRadio() {
    setError(null);
    setCargando(true);
    try {
      const nuevoRadio = Math.round((datos.radioAplicadoKm || 10) * 2);
      const nuevo = await buscarProfesionalesApi(token, {
        categoriaId: categoria.idCategoria,
        latitud,
        longitud,
        radioKm: nuevoRadio
      });
      setDatos(nuevo);
    } catch (e) {
      setError(e.mensaje || 'No fue posible ampliar la búsqueda.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <View style={estilos.barraResumen}>
        <Ionicons name="location" size={16} color={COLORES.primario} />
        <Text style={estilos.encabezado}>
          {categoria.nombre} • {datos.totalResultados} resultado(s) en {datos.radioAplicadoKm} km
        </Text>
      </View>

      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      {datos.resultados.length === 0 ? (
        <View>
          <TarjetaAviso tipo="alerta" titulo="Sin resultados cercanos" mensaje={datos.mensajeSugerencia} />
          <BotonPrimario
            titulo={`Ampliar búsqueda a ${Math.round((datos.radioAplicadoKm || 10) * 2)} km`}
            icono="locate-outline"
            onPress={ampliarRadio}
            cargando={cargando}
          />
        </View>
      ) : (
        datos.resultados.map((pro) => (
          <TouchableOpacity
            key={pro.idProfesional}
            style={estilos.tarjeta}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('PerfilProfesional', { idProfesional: pro.idProfesional })}
          >
            <View style={estilos.filaTop}>
              <AvatarIniciales nombre={pro.nombre} tamano={50} verificado />
              <View style={{ flex: 1 }}>
                <View style={estilos.filaSuperior}>
                  <Text style={estilos.nombre}>{pro.nombre}</Text>
                  <BadgeEstado estado="VERIFICADO" texto={pro.selloVerificacion || 'Verificado'} />
                </View>
                <Text style={estilos.ubicacion}>{pro.ubicacion} • {pro.distanciaKm} km</Text>
                <View style={estilos.filaInferior}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="star" size={14} color="#F59E0B" />
                    <Text style={estilos.calificacion}>
                      {Number(pro.calificacionPromedio || 0).toFixed(1)} ({pro.totalResenas} reseñas)
                    </Text>
                  </View>
                  {pro.tarifaBase ? (
                    <Text style={estilos.tarifa}>Desde ${Number(pro.tarifaBase).toLocaleString('es-CO')}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: ESPACIADO.md,
    backgroundColor: COLORES.fondo,
    flexGrow: 1
  },
  barraResumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12
  },
  encabezado: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.textoSecundario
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
  filaTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center'
  },
  filaSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6
  },
  nombre: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto,
    flex: 1
  },
  ubicacion: {
    color: COLORES.textoSecundario,
    fontSize: 12.5,
    marginTop: 2
  },
  filaInferior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8
  },
  calificacion: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.texto
  },
  tarifa: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.primario
  }
});
