import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { resolverReporteApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const ACCIONES = [
  { codigo: 'ADVERTENCIA', etiqueta: 'Advertencia formal' },
  { codigo: 'SUSPENSION_TEMPORAL', etiqueta: 'Suspensión temporal' },
  { codigo: 'DESACTIVACION', etiqueta: 'Desactivación definitiva' },
  { codigo: 'DESCARTAR', etiqueta: 'Descartar reporte' }
];

const DECISIONES_PAGO = [
  { codigo: 'SIN_CAMBIO', etiqueta: 'Sin cambio en pago' },
  { codigo: 'REEMBOLSAR', etiqueta: 'Reembolsar al cliente' },
  { codigo: 'LIBERAR', etiqueta: 'Liberar al profesional' }
];

export default function DetalleReporteAdminScreen({ route }) {
  const { token } = useAuth();
  const [reporte, setReporte] = useState(route.params.reporte);
  const [accion, setAccion] = useState('ADVERTENCIA');
  const [diasSuspension, setDiasSuspension] = useState('7');
  const [decisionPago, setDecisionPago] = useState('SIN_CAMBIO');
  const [justificacion, setJustificacion] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  async function manejarResolver() {
    if (!justificacion.trim()) {
      setError('La justificación es obligatoria para dejar registro en auditoría.');
      return;
    }

    const payload = {
      accion,
      justificacion: justificacion.trim(),
      diasSuspension: accion === 'SUSPENSION_TEMPORAL' ? Number(diasSuspension) || 7 : null,
      decisionPago: reporte.tienePagoRetenido ? decisionPago : 'SIN_CAMBIO'
    };

    setProcesando(true);
    setError(null);
    try {
      const actualizado = await resolverReporteApi(token, reporte.idReporte, payload);
      setReporte(actualizado);
      Alert.alert(
        'Resolución registrada',
        `El reporte #${reporte.idReporte} quedó cerrado de forma inmutable en auditoría.`
      );
    } catch (e) {
      setError(e.mensaje || 'No se pudo aplicar la resolución.');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      {reporte.esPrioritario ? (
        <TarjetaAviso
          tipo="error"
          titulo="Caso prioritario por reincidencia"
          mensaje="El usuario reportado acumula incidentes previos. Revisa con atención antes de liberar fondos."
        />
      ) : null}

      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      <View style={estilos.tarjeta}>
        <View style={estilos.filaHeader}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.titulo}>
              Reporte #{reporte.idReporte} • Solicitud #{reporte.idSolicitud}
            </Text>
            <Text style={estilos.categoriaTxt}>{reporte.nombreCategoria || 'Servicio general'}</Text>
          </View>
          <BadgeEstado estado={reporte.estadoReporte} />
        </View>

        <View style={estilos.motivoCaja}>
          <Text style={estilos.motivoLbl}>Motivo reportado</Text>
          <Text style={estilos.motivoVal}>{reporte.etiquetaMotivo || reporte.motivo}</Text>
          {reporte.descripcion ? (
            <Text style={estilos.descTxt}>{reporte.descripcion}</Text>
          ) : null}
        </View>
      </View>

      <View style={estilos.tarjeta}>
        <Text style={estilos.subtitulo}>Comparativa de partes involucradas</Text>
        <View style={estilos.gridPartes}>
          <View style={estilos.cardParte}>
            <AvatarIniciales nombre={reporte.nombreReportante} tamano={40} />
            <Text style={estilos.parteRol}>REPORTANTE</Text>
            <Text style={estilos.parteNombre} numberOfLines={2}>{reporte.nombreReportante}</Text>
            <Text style={estilos.parteMeta}>
              {reporte.rolReportante} • {reporte.reportesPreviosReportante || 0} prev.
            </Text>
          </View>

          <View style={[estilos.cardParte, { borderColor: COLORES.peligroBorde, backgroundColor: '#FFFBFB' }]}>
            <AvatarIniciales nombre={reporte.nombreReportado} tamano={40} />
            <Text style={[estilos.parteRol, { color: COLORES.peligro }]}>REPORTADO</Text>
            <Text style={estilos.parteNombre} numberOfLines={2}>{reporte.nombreReportado}</Text>
            <Text style={estilos.parteMeta}>
              {reporte.rolReportado} • {reporte.reportesPreviosReportado || 0} prev.
            </Text>
          </View>
        </View>
      </View>

      {reporte.tienePagoRetenido ? (
        <TarjetaAviso
          tipo="paypal"
          titulo="Pago PayPal retenido en custodia"
          mensaje={`Estado actual del pago: ${reporte.estadoPagoSolicitud || 'RETENIDO'}. Puedes decidir si reembolsar al cliente o liberar fondos al profesional.`}
        />
      ) : null}

      {reporte.estadoReporte === 'PENDIENTE' ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Acción disciplinaria</Text>
          <View style={estilos.filaChips}>
            {ACCIONES.map((item) => {
              const activo = accion === item.codigo;
              return (
                <TouchableOpacity
                  key={item.codigo}
                  style={[estilos.chip, activo && estilos.chipActivo]}
                  onPress={() => setAccion(item.codigo)}
                >
                  <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>{item.etiqueta}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {accion === 'SUSPENSION_TEMPORAL' ? (
            <CampoTexto
              etiqueta="Días de suspensión"
              icono="time-outline"
              valor={diasSuspension}
              onChangeText={setDiasSuspension}
              keyboardType="numeric"
              placeholder="Ej. 7"
            />
          ) : null}

          {reporte.tienePagoRetenido ? (
            <View style={{ marginTop: 4 }}>
              <Text style={estilos.subtitulo}>Decisión sobre el pago en custodia</Text>
              <View style={estilos.filaChips}>
                {DECISIONES_PAGO.map((dec) => {
                  const activo = decisionPago === dec.codigo;
                  return (
                    <TouchableOpacity
                      key={dec.codigo}
                      style={[estilos.chip, activo && estilos.chipPaypal]}
                      onPress={() => setDecisionPago(dec.codigo)}
                    >
                      <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>{dec.etiqueta}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}

          <CampoTexto
            etiqueta="Justificación de auditoría (obligatoria)"
            icono="document-text-outline"
            valor={justificacion}
            onChangeText={setJustificacion}
            placeholder="Describe la evidencia revisada y el criterio de resolución"
            multiline
          />

          <BotonPrimario
            titulo="Confirmar resolución definitiva"
            icono="checkmark-done-circle"
            onPress={manejarResolver}
            cargando={procesando}
          />
        </View>
      ) : (
        <View style={estilos.tarjetaAuditoria}>
          <View style={estilos.auditoriaHeader}>
            <Ionicons name="lock-closed" size={18} color={COLORES.exito} />
            <Text style={estilos.auditoriaTitulo}>Resolución cerrada (inmutable)</Text>
          </View>
          <View style={estilos.auditoriaLinea}>
            <Text style={estilos.auditoriaLbl}>Acción aplicada</Text>
            <Text style={estilos.auditoriaVal}>{reporte.accionTomada || 'N/A'}</Text>
          </View>
          {reporte.diasSuspension ? (
            <View style={estilos.auditoriaLinea}>
              <Text style={estilos.auditoriaLbl}>Días de suspensión</Text>
              <Text style={estilos.auditoriaVal}>{reporte.diasSuspension} días</Text>
            </View>
          ) : null}
          <View style={estilos.auditoriaLinea}>
            <Text style={estilos.auditoriaLbl}>Decisión de pago</Text>
            <Text style={estilos.auditoriaVal}>{reporte.decisionPago || 'SIN_CAMBIO'}</Text>
          </View>
          <View style={{ marginTop: 8 }}>
            <Text style={estilos.auditoriaLbl}>Justificación</Text>
            <Text style={estilos.descTxt}>{reporte.justificacionResolucion}</Text>
          </View>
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
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  filaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8
  },
  titulo: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORES.texto
  },
  categoriaTxt: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  motivoCaja: {
    marginTop: 12,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.sm,
    padding: 12
  },
  motivoLbl: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORES.textoTenue,
    textTransform: 'uppercase'
  },
  motivoVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.primario,
    marginTop: 2
  },
  descTxt: {
    fontSize: 13.5,
    color: COLORES.texto,
    marginTop: 6,
    lineHeight: 19
  },
  subtitulo: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  gridPartes: {
    flexDirection: 'row',
    gap: 10
  },
  cardParte: {
    flex: 1,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORES.borde,
    alignItems: 'center'
  },
  parteRol: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORES.textoSecundario,
    marginTop: 8,
    letterSpacing: 0.4
  },
  parteNombre: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORES.texto,
    textAlign: 'center',
    marginTop: 2
  },
  parteMeta: {
    fontSize: 11.5,
    color: COLORES.textoSecundario,
    textAlign: 'center',
    marginTop: 3
  },
  filaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  chipActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  chipPaypal: {
    backgroundColor: COLORES.paypal,
    borderColor: COLORES.paypalOscuro
  },
  textoChip: {
    color: COLORES.texto,
    fontSize: 12.5,
    fontWeight: '600'
  },
  textoChipActivo: {
    color: COLORES.blanco,
    fontWeight: '800'
  },
  tarjetaAuditoria: {
    backgroundColor: COLORES.exitoFondo,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.exitoBorde
  },
  auditoriaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10
  },
  auditoriaTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: '#065F46'
  },
  auditoriaLinea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5'
  },
  auditoriaLbl: {
    fontSize: 12.5,
    color: '#047857',
    fontWeight: '600'
  },
  auditoriaVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORES.texto
  }
});
