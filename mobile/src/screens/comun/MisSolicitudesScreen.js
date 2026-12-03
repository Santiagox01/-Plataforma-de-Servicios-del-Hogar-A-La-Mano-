import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { listarMisSolicitudesApi } from '../../api/solicitudesApi';
import { useAuth } from '../../context/AuthContext';
import {
  BadgeEstado,
  BarraNavegacionInferior,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const FILTROS = [
  { id: 'TODAS', etiqueta: 'Todas' },
  { id: 'ACTIVAS', etiqueta: 'Activas' },
  { id: 'POR_PAGAR', etiqueta: 'Por pagar' },
  { id: 'COMPLETADAS', etiqueta: 'Completadas' }
];

export default function MisSolicitudesScreen({ navigation }) {
  const { token, usuario } = useAuth();
  const [solicitudes, setSolicitudes] = useState([]);
  const [filtro, setFiltro] = useState('TODAS');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarMisSolicitudesApi(token);
      setSolicitudes(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudieron cargar las solicitudes.');
    } finally {
      setCargando(false);
    }
  }

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', cargar);
    return unsubscribe;
  }, [navigation]);

  const filtradas = useMemo(() => {
    if (filtro === 'TODAS') return solicitudes;
    if (filtro === 'ACTIVAS') {
      return solicitudes.filter((s) => ['PENDIENTE', 'ACEPTADA', 'EN_CAMINO', 'EN_PROGRESO'].includes(s.estadoSolicitud));
    }
    if (filtro === 'POR_PAGAR') {
      return solicitudes.filter((s) => s.puedePagar || s.estadoPago === 'PENDIENTE_APROBACION' || s.estadoPago === 'RETENIDO');
    }
    return solicitudes.filter((s) => ['FINALIZADA', 'PAGADA'].includes(s.estadoSolicitud) || s.estadoPago === 'LIBERADO');
  }, [solicitudes, filtro]);

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.barraFiltros}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.filaChips}>
          {FILTROS.map((f) => {
            const activo = filtro === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[estilos.chip, activo && estilos.chipActivo]}
                onPress={() => setFiltro(f.id)}
              >
                <Text style={[estilos.chipTxt, activo && estilos.chipTxtActivo]}>{f.etiqueta}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={estilos.contenedor}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} tintColor={COLORES.primario} />}
      >
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        {filtradas.length === 0 ? (
          <View style={estilos.vacioCard}>
            <Ionicons name="document-text-outline" size={34} color={COLORES.textoTenue} />
            <Text style={estilos.vacioTitulo}>Sin solicitudes en esta vista</Text>
            <Text style={estilos.vacioSub}>Desliza hacia abajo para actualizar o cambia el filtro superior.</Text>
          </View>
        ) : (
          filtradas.map((s) => {
            const meta = obtenerMetaCategoria(s.nombreCategoria);
            const pagable = Boolean(s.puedePagar);
            return (
              <TouchableOpacity
                key={s.idSolicitud}
                style={[estilos.tarjeta, pagable && estilos.tarjetaPagable]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('DetalleSolicitud', { idSolicitud: s.idSolicitud })}
              >
                <View style={estilos.filaTop}>
                  <View style={[estilos.icoCat, { backgroundColor: meta.fondo }]}>
                    <Ionicons name={meta.icono} size={20} color={meta.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.categoria}>#{s.idSolicitud} • {s.nombreCategoria}</Text>
                    <Text style={estilos.persona}>
                      {usuario?.rol === 'PROFESIONAL' ? `Cliente: ${s.nombreCliente}` : `Profesional: ${s.nombreProfesional}`}
                    </Text>
                  </View>
                  <BadgeEstado estado={s.estadoSolicitud} />
                </View>

                <Text style={estilos.desc} numberOfLines={2}>{s.descripcion}</Text>

                <View style={estilos.filaPie}>
                  <View>
                    <Text style={estilos.precioLbl}>
                      {s.precioFinal ? 'Precio acordado' : 'Estimado'}
                    </Text>
                    <Text style={estilos.precioVal}>
                      ${Number(s.precioFinal || s.precioEstimado).toLocaleString('es-CO')} COP
                    </Text>
                  </View>

                  <View style={estilos.accionesPie}>
                    {s.estadoPago ? <BadgeEstado estado={s.estadoPago} /> : null}
                    {pagable ? (
                      <View style={estilos.tagPagar}>
                        <Ionicons name="card" size={12} color={COLORES.paypalOscuro} />
                        <Text style={estilos.tagPagarTxt}>Pagar PayPal</Text>
                      </View>
                    ) : s.chatHabilitado ? (
                      <View style={estilos.tagChat}>
                        <Ionicons name="chatbubble-ellipses" size={12} color={COLORES.primario} />
                        <Text style={estilos.tagChatTxt}>Chat</Text>
                      </View>
                    ) : null}
                    <Ionicons name="chevron-forward" size={18} color={COLORES.textoTenue} />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <BarraNavegacionInferior rol={usuario?.rol} activa="MisSolicitudes" navigation={navigation} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo
  },
  barraFiltros: {
    backgroundColor: COLORES.tarjeta,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde,
    paddingVertical: 10
  },
  filaChips: {
    paddingHorizontal: ESPACIADO.md,
    gap: 8
  },
  chip: {
    borderRadius: RADIOS.pill,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  chipActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  chipTxt: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORES.textoSecundario
  },
  chipTxtActivo: {
    color: COLORES.blanco
  },
  contenedor: {
    padding: ESPACIADO.md,
    flexGrow: 1
  },
  vacioCard: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 28,
    alignItems: 'center',
    marginTop: 12
  },
  vacioTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 8
  },
  vacioSub: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    marginTop: 4,
    textAlign: 'center'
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
  tarjetaPagable: {
    borderColor: COLORES.paypalBorde,
    borderWidth: 1.5
  },
  filaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  icoCat: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  categoria: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  persona: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.textoSecundario,
    marginTop: 1
  },
  desc: {
    fontSize: 13,
    color: COLORES.texto,
    marginVertical: 10,
    lineHeight: 19
  },
  filaPie: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  },
  precioLbl: {
    fontSize: 11,
    color: COLORES.textoSecundario
  },
  precioVal: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORES.texto
  },
  accionesPie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  tagPagar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.paypalSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  tagPagarTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.paypalOscuro
  },
  tagChat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.primarioSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  tagChatTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.primario
  }
});
