import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  listarCasosSoporteAdminApi,
  responderCasoSoporteApi
} from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BadgeEstado,
  BarraNavegacionInferior,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function BandejaSoporteAdminScreen({ navigation }) {
  const { token } = useAuth();
  const [casos, setCasos] = useState([]);
  const [respuestas, setRespuestas] = useState({});
  const [cerrarMap, setCerrarMap] = useState({});
  const [cargando, setCargando] = useState(false);
  const [enviandoId, setEnviandoId] = useState(null);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const lista = await listarCasosSoporteAdminApi(token);
      setCasos(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar la bandeja de soporte.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const unsub = navigation.addListener('focus', cargar);
    return unsub;
  }, [navigation]);

  async function manejarRespuesta(idCaso) {
    const texto = (respuestas[idCaso] || '').trim();
    if (!texto) {
      setError('Escribe una respuesta antes de enviar.');
      return;
    }

    setEnviandoId(idCaso);
    setError(null);
    setExito(null);
    try {
      const cerrar = cerrarMap[idCaso] ?? true;
      await responderCasoSoporteApi(token, idCaso, { respuesta: texto, cerrar });
      setRespuestas((prev) => ({ ...prev, [idCaso]: '' }));
      setExito('Respuesta enviada al usuario correctamente.');
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No fue posible responder el caso.');
    } finally {
      setEnviandoId(null);
    }
  }

  const abiertos = casos.filter((c) => c.estadoCaso === 'ABIERTO').length;

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={estilos.contenedor}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} tintColor={COLORES.primario} />}
      >
        <View style={estilos.resumenBar}>
          <View style={estilos.resumenBadge}>
            <Ionicons name="headset" size={16} color={COLORES.indigo} />
            <Text style={estilos.resumenTxt}>{casos.length} casos totales</Text>
          </View>
          <View style={[estilos.resumenBadge, { backgroundColor: COLORES.alertaFondo }]}>
            <Text style={[estilos.resumenTxt, { color: '#92400E' }]}>{abiertos} abiertos</Text>
          </View>
        </View>

        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
        {exito ? <TarjetaAviso tipo="exito" mensaje={exito} /> : null}

        {casos.length === 0 ? (
          <View style={estilos.vacioCard}>
            <Ionicons name="mail-open-outline" size={32} color={COLORES.textoTenue} />
            <Text style={estilos.vacioTitulo}>Bandeja vacía</Text>
            <Text style={estilos.vacioSub}>No hay tickets de soporte registrados por el momento.</Text>
          </View>
        ) : (
          casos.map((c) => {
            const cerrarActivo = cerrarMap[c.idCaso] ?? true;
            return (
              <View key={c.idCaso} style={estilos.tarjeta}>
                <View style={estilos.filaHeader}>
                  <AvatarIniciales nombre={c.nombreUsuario} tamano={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.codigoTxt}>
                      Caso #{c.numeroCaso || c.idCaso}{c.idSolicitud ? ` • Solicitud #${c.idSolicitud}` : ''}
                    </Text>
                    <Text style={estilos.usuarioTxt}>{c.nombreUsuario || `Usuario #${c.idUsuario}`}</Text>
                  </View>
                  <BadgeEstado estado={c.estadoCaso} />
                </View>

                <Text style={estilos.asuntoTxt}>{c.asunto}</Text>
                <Text style={estilos.descTxt}>{c.descripcion}</Text>

                {c.respuestaAdmin ? (
                  <View style={estilos.respuestaCaja}>
                    <View style={estilos.respuestaHeader}>
                      <Ionicons name="shield-checkmark" size={14} color={COLORES.exito} />
                      <Text style={estilos.respuestaLbl}>Respuesta oficial</Text>
                    </View>
                    <Text style={estilos.respuestaTxt}>{c.respuestaAdmin}</Text>
                  </View>
                ) : null}

                {c.estadoCaso !== 'CERRADO' ? (
                  <View style={estilos.zonaRespuesta}>
                    <CampoTexto
                      etiqueta="Responder caso"
                      icono="chatbox-ellipses-outline"
                      valor={respuestas[c.idCaso] || ''}
                      onChangeText={(txt) => setRespuestas((prev) => ({ ...prev, [c.idCaso]: txt }))}
                      placeholder="Redacta la solución o aclaración para el usuario"
                      multiline
                    />
                    <View style={estilos.filaCerrar}>
                      <Text style={estilos.cerrarLbl}>Marcar caso como cerrado al responder</Text>
                      <Switch
                        value={cerrarActivo}
                        onValueChange={(v) => setCerrarMap((prev) => ({ ...prev, [c.idCaso]: v }))}
                        trackColor={{ true: COLORES.exitoBorde, false: COLORES.borde }}
                        thumbColor={cerrarActivo ? COLORES.exito : COLORES.textoTenue}
                      />
                    </View>
                    <BotonPrimario
                      titulo="Enviar respuesta"
                      icono="send"
                      variante="secundario"
                      compacto
                      cargando={enviandoId === c.idCaso}
                      onPress={() => manejarRespuesta(c.idCaso)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <BarraNavegacionInferior
        rol="ADMINISTRADOR"
        activa="BandejaSoporteAdmin"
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
  resumenBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12
  },
  resumenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORES.indigoFondo,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  resumenTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORES.indigo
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
  filaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  codigoTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORES.textoTenue
  },
  usuarioTxt: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORES.texto
  },
  asuntoTxt: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 10
  },
  descTxt: {
    fontSize: 13.5,
    color: COLORES.textoSecundario,
    marginTop: 4,
    lineHeight: 19
  },
  respuestaCaja: {
    marginTop: 10,
    backgroundColor: COLORES.exitoFondo,
    borderRadius: RADIOS.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORES.exitoBorde
  },
  respuestaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4
  },
  respuestaLbl: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#065F46'
  },
  respuestaTxt: {
    fontSize: 13,
    color: COLORES.texto,
    lineHeight: 18
  },
  zonaRespuesta: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde
  },
  filaCerrar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  cerrarLbl: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8
  }
});
