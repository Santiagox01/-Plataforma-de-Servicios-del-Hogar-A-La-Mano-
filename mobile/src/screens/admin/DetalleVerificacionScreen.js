import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  aprobarProfesionalApi,
  obtenerUrlsDocumentosApi,
  rechazarProfesionalApi
} from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function DetalleVerificacionScreen({ navigation, route }) {
  const { token } = useAuth();
  const { profesional } = route.params;
  const [urls, setUrls] = useState(null);
  const [cargandoDocs, setCargandoDocs] = useState(false);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [decisionFinal, setDecisionFinal] = useState(null);
  const [error, setError] = useState(null);

  async function cargarDocumentos() {
    setCargandoDocs(true);
    setError(null);
    try {
      const resp = await obtenerUrlsDocumentosApi(token, profesional.idProfesional);
      setUrls(resp);
    } catch (e) {
      setError(e.mensaje || 'No se pudieron generar las URLs firmadas.');
    } finally {
      setCargandoDocs(false);
    }
  }

  useEffect(() => {
    cargarDocumentos();
  }, [profesional.idProfesional]);

  async function manejarAprobacion() {
    setProcesando(true);
    setError(null);
    try {
      await aprobarProfesionalApi(token, profesional.idProfesional);
      setDecisionFinal('APROBADO');
      Alert.alert(
        'Profesional aprobado',
        `${profesional.nombre} ya está verificado y visible en el catálogo para recibir solicitudes.`
      );
    } catch (e) {
      setError(e.mensaje || 'No se pudo aprobar la solicitud.');
    } finally {
      setProcesando(false);
    }
  }

  async function manejarRechazo() {
    if (!motivoRechazo.trim()) {
      setError('Debes indicar el motivo del rechazo para notificar al solicitante.');
      return;
    }
    setProcesando(true);
    setError(null);
    try {
      await rechazarProfesionalApi(token, profesional.idProfesional, motivoRechazo.trim());
      setDecisionFinal('RECHAZADO');
      Alert.alert(
        'Solicitud rechazada',
        `Se notificó a ${profesional.nombre} para corregir y recargar sus documentos.`
      );
    } catch (e) {
      setError(e.mensaje || 'No se pudo rechazar la solicitud.');
    } finally {
      setProcesando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <View style={estilos.tarjetaHero}>
        <View style={estilos.filaPerfil}>
          <AvatarIniciales nombre={profesional.nombre} tamano={56} verificado={decisionFinal === 'APROBADO'} />
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>{profesional.nombre}</Text>
            <Text style={estilos.metaTxt}>{profesional.correo}</Text>
            <Text style={estilos.metaTxt}>Tel. {profesional.celular} • {profesional.ubicacion}</Text>
          </View>
        </View>

        <View style={estilos.filaEstado}>
          <BadgeEstado
            estado={decisionFinal === 'APROBADO' ? 'VERIFICADO' : decisionFinal === 'RECHAZADO' ? 'RECHAZADO' : 'PENDIENTE_VERIFICACION'}
            texto={decisionFinal === 'APROBADO' ? 'Verificado' : decisionFinal === 'RECHAZADO' ? 'Rechazado' : 'Pendiente de revisión'}
          />
          <Text style={estilos.fechaTxt}>
            ID #{profesional.idProfesional} • {profesional.cantidadCertificaciones || 0} cert.
          </Text>
        </View>

        {profesional.categorias?.length > 0 ? (
          <View style={estilos.filaCats}>
            {profesional.categorias.map((cat, idx) => {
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
      </View>

      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      {decisionFinal ? (
        <View style={{ marginBottom: 12 }}>
          <TarjetaAviso
            tipo={decisionFinal === 'APROBADO' ? 'exito' : 'alerta'}
            titulo={decisionFinal === 'APROBADO' ? 'Verificación aprobada' : 'Solicitud rechazada'}
            mensaje={
              decisionFinal === 'APROBADO'
                ? 'El profesional quedó habilitado y visible en el marketplace.'
                : `Motivo enviado: ${motivoRechazo.trim()}`
            }
          />
          <BotonPrimario
            titulo="Volver a cola de verificación"
            icono="arrow-back"
            variante="secundario"
            onPress={() => navigation.goBack()}
          />
        </View>
      ) : null}

      <View style={estilos.tarjeta}>
        <View style={estilos.headerSeccion}>
          <Ionicons name="lock-closed" size={18} color={COLORES.paypalOscuro} />
          <Text style={estilos.subtitulo}>Expediente en Supabase Storage</Text>
        </View>
        <Text style={estilos.notaSeguridad}>
          {urls?.expiraEnSegundos
            ? `URLs firmadas temporales válidas por ${urls.expiraEnSegundos} s para proteger los datos de identidad.`
            : 'Los documentos se almacenan cifrados fuera de la base de datos principal.'}
        </Text>

        {cargandoDocs ? (
          <ActivityIndicator color={COLORES.primario} style={{ marginVertical: 14 }} />
        ) : urls ? (
          <View>
            <BotonPrimario
              titulo="Abrir documento de identidad"
              icono="id-card-outline"
              variante="paypal"
              onPress={() => Linking.openURL(urls.urlDocumentoIdentidad)}
            />
            {urls.urlsCertificaciones?.map((url, idx) => (
              <BotonPrimario
                key={idx}
                titulo={`Ver certificación técnica #${idx + 1}`}
                icono="ribbon-outline"
                variante="contorno"
                compacto
                onPress={() => Linking.openURL(url)}
              />
            ))}
            <BotonPrimario
              titulo="Renovar enlaces firmados"
              icono="refresh"
              variante="suave"
              compacto
              onPress={cargarDocumentos}
            />
          </View>
        ) : null}
      </View>

      {!decisionFinal ? (
        <View style={estilos.tarjeta}>
          <Text style={estilos.subtitulo}>Decisión de validación</Text>
          <BotonPrimario
            titulo="Aprobar profesional y habilitar catálogo"
            icono="checkmark-circle"
            variante="exito"
            onPress={manejarAprobacion}
            cargando={procesando}
          />

          <View style={estilos.separador} />

          <CampoTexto
            etiqueta="Motivo de rechazo (si la documentación no cumple)"
            icono="alert-circle-outline"
            valor={motivoRechazo}
            onChangeText={setMotivoRechazo}
            placeholder="Ej. Cédula borrosa o certificado vencido"
            multiline
          />
          <BotonPrimario
            titulo="Rechazar solicitud"
            icono="close-circle"
            variante="peligro"
            onPress={manejarRechazo}
            cargando={procesando}
          />
        </View>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: ESPACIADO.md,
    paddingBottom: 32,
    backgroundColor: COLORES.fondo
  },
  tarjetaHero: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  filaPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  nombre: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORES.texto
  },
  metaTxt: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  filaEstado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12
  },
  fechaTxt: {
    fontSize: 12,
    color: COLORES.textoTenue,
    fontWeight: '600'
  },
  filaCats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  catChipTxt: {
    fontSize: 12,
    fontWeight: '700'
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
  headerSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 6
  },
  subtitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  notaSeguridad: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    lineHeight: 18,
    marginBottom: 10
  },
  separador: {
    height: 1,
    backgroundColor: COLORES.borde,
    marginVertical: 14
  }
});
