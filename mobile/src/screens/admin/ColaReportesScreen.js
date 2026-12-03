import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { listarColaReportesApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  BadgeEstado,
  BarraNavegacionInferior,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const FILTROS = [
  { id: null, etiqueta: 'Todos' },
  { id: 'PENDIENTE', etiqueta: 'Pendientes' },
  { id: 'RESUELTO', etiqueta: 'Resueltos' }
];

export default function ColaReportesScreen({ navigation }) {
  const { token } = useAuth();
  const [reportes, setReportes] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function cargar(estadoTarget = filtroEstado) {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarColaReportesApi(token, estadoTarget);
      setReportes(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar la cola de reportes.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => cargar(filtroEstado));
    return unsub;
  }, [navigation, filtroEstado]);

  function cambiarFiltro(nuevoEstado) {
    setFiltroEstado(nuevoEstado);
    cargar(nuevoEstado);
  }

  return (
    <View style={estilos.pantalla}>
      <View style={estilos.barraFiltros}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.filaChips}>
          {FILTROS.map((f) => {
            const activo = filtroEstado === f.id;
            return (
              <TouchableOpacity
                key={f.etiqueta}
                style={[estilos.chip, activo && estilos.chipActivo]}
                onPress={() => cambiarFiltro(f.id)}
              >
                <Text style={[estilos.chipTxt, activo && estilos.chipTxtActivo]}>{f.etiqueta}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={estilos.contenedor}
        refreshControl={
          <RefreshControl refreshing={cargando} onRefresh={() => cargar(filtroEstado)} tintColor={COLORES.primario} />
        }
      >
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        {reportes.length === 0 ? (
          <View style={estilos.vacioCard}>
            <Ionicons name="shield-checkmark-outline" size={34} color={COLORES.exito} />
            <Text style={estilos.vacioTitulo}>Sin reportes en esta vista</Text>
            <Text style={estilos.vacioSub}>Los casos prioritarios y disputas con custodia retenida aparecerán aquí.</Text>
          </View>
        ) : (
          reportes.map((r) => (
            <TouchableOpacity
              key={r.idReporte}
              activeOpacity={0.86}
              style={[estilos.tarjeta, r.esPrioritario && estilos.tarjetaPrioritaria]}
              onPress={() => navigation.navigate('DetalleReporteAdmin', { reporte: r })}
            >
              {r.esPrioritario ? (
                <View style={estilos.bannerPrioridad}>
                  <Ionicons name="flame" size={14} color={COLORES.blanco} />
                  <Text style={estilos.bannerPrioridadTxt}>PRIORITARIO • REINCIDENTE</Text>
                </View>
              ) : null}

              <View style={estilos.filaTop}>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.titulo}>
                    Reporte #{r.idReporte} • {r.nombreCategoria || `Solicitud #${r.idSolicitud}`}
                  </Text>
                  <Text style={estilos.motivoTxt}>{r.etiquetaMotivo || r.motivo}</Text>
                </View>
                <BadgeEstado estado={r.estadoReporte} />
              </View>

              <View style={estilos.partesBox}>
                <View style={estilos.parteRow}>
                  <Ionicons name="person-outline" size={14} color={COLORES.textoSecundario} />
                  <Text style={estilos.parteTxt}>
                    Reporta: <Text style={estilos.parteBold}>{r.nombreReportante}</Text> ({r.rolReportante})
                  </Text>
                </View>
                <View style={estilos.parteRow}>
                  <Ionicons name="alert-circle-outline" size={14} color={COLORES.peligro} />
                  <Text style={estilos.parteTxt}>
                    Reportado: <Text style={estilos.parteBold}>{r.nombreReportado}</Text> ({r.rolReportado}) •{' '}
                    {r.reportesPreviosReportado || 0} previo(s)
                  </Text>
                </View>
              </View>

              <View style={estilos.filaFooter}>
                {r.tienePagoRetenido ? (
                  <View style={estilos.escrowPill}>
                    <Ionicons name="shield-checkmark" size={13} color={COLORES.paypalOscuro} />
                    <Text style={estilos.escrowPillTxt}>Pago PayPal en custodia</Text>
                  </View>
                ) : (
                  <Text style={estilos.fechaTxt}>Solicitud #{r.idSolicitud}</Text>
                )}

                <View style={estilos.linkDetalle}>
                  <Text style={estilos.linkDetalleTxt}>
                    {r.estadoReporte === 'PENDIENTE' ? 'Auditar y resolver' : 'Ver auditoría'}
                  </Text>
                  <Ionicons name="chevron-forward" size={15} color={COLORES.primario} />
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <BarraNavegacionInferior
        rol="ADMINISTRADOR"
        activa="ColaReportes"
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
    fontSize: 13,
    fontWeight: '600',
    color: COLORES.textoSecundario
  },
  chipTxtActivo: {
    color: COLORES.blanco,
    fontWeight: '800'
  },
  contenedor: {
    padding: ESPACIADO.md,
    paddingBottom: 28
  },
  vacioCard: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  vacioTitulo: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 8
  },
  vacioSub: {
    fontSize: 12.5,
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
  tarjetaPrioritaria: {
    borderColor: COLORES.peligro,
    borderWidth: 1.5
  },
  bannerPrioridad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: COLORES.peligro,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginBottom: 8
  },
  bannerPrioridadTxt: {
    color: COLORES.blanco,
    fontSize: 10.5,
    fontWeight: '900'
  },
  filaTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8
  },
  titulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  motivoTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.primario,
    marginTop: 2
  },
  partesBox: {
    marginTop: 10,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.sm,
    padding: 10,
    gap: 5
  },
  parteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  parteTxt: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    flex: 1
  },
  parteBold: {
    color: COLORES.texto,
    fontWeight: '700'
  },
  filaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  },
  escrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORES.paypalSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  escrowPillTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.paypalOscuro
  },
  fechaTxt: {
    fontSize: 12,
    color: COLORES.textoTenue
  },
  linkDetalle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  linkDetalleTxt: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORES.primario
  }
});
