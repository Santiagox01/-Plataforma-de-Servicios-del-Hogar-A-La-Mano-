import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { enviarMensajeApi, listarMensajesApi, marcarMensajeLeidoApi } from '../../api/chatApi';
import { useAuth } from '../../context/AuthContext';
import { TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const INTERVALO_POLLING_MS = 2000;

export default function ChatScreen({ route }) {
  const insets = useSafeAreaInsets();
  const { token, usuario } = useAuth();
  const { idSolicitud } = route.params;
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  async function sincronizarMensajes() {
    try {
      const lista = await listarMensajesApi(token, idSolicitud);
      setMensajes(lista || []);
      for (const m of lista || []) {
        if (m.idRemitente !== usuario?.idUsuario && m.estadoMensaje === 'ENVIADO') {
          await marcarMensajeLeidoApi(token, idSolicitud, m.idMensaje).catch(() => {});
        }
      }
    } catch (e) {
      setError(e.mensaje || 'No se pudieron cargar los mensajes.');
    }
  }

  useEffect(() => {
    sincronizarMensajes();
    const timer = setInterval(sincronizarMensajes, INTERVALO_POLLING_MS);
    return () => clearInterval(timer);
  }, [idSolicitud, token]);

  async function enviar() {
    if (!texto.trim() || enviando) return;
    setError(null);
    setEnviando(true);
    try {
      const nuevo = await enviarMensajeApi(token, idSolicitud, texto.trim());
      setMensajes((prev) => [...prev, nuevo]);
      setTexto('');
    } catch (e) {
      setError(e.mensaje || 'No se pudo enviar el mensaje.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={estilos.barraVivo}>
        <View style={estilos.dotVivo} />
        <Text style={estilos.txtVivo}>Solicitud #{idSolicitud} • Sincronización cada 2 s</Text>
      </View>

      {error ? (
        <View style={{ paddingHorizontal: ESPACIADO.md, paddingTop: 8 }}>
          <TarjetaAviso tipo="error" mensaje={error} />
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        style={estilos.lista}
        contentContainerStyle={{ padding: ESPACIADO.md }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {mensajes.length === 0 ? (
          <View style={estilos.vacioWrap}>
            <Ionicons name="chatbubbles-outline" size={34} color={COLORES.textoTenue} />
            <Text style={estilos.vacio}>Aún no hay mensajes. Coordina los detalles por aquí.</Text>
          </View>
        ) : (
          mensajes.map((m) => {
            const esMio = m.idRemitente === usuario?.idUsuario;
            const leido = m.estadoMensaje === 'LEIDO';
            return (
              <View key={m.idMensaje} style={[estilos.burbuja, esMio ? estilos.burbujaMia : estilos.burbujaOtro]}>
                {!esMio ? <Text style={estilos.autor}>{m.nombreRemitente}</Text> : null}
                <Text style={[estilos.contenido, esMio && estilos.textoBlanco]}>{m.contenido}</Text>
                <View style={estilos.filaMeta}>
                  <Text style={[estilos.estado, esMio && { color: 'rgba(255,255,255,0.82)' }]}>
                    {m.estadoMensaje}
                  </Text>
                  {esMio ? (
                    <Ionicons
                      name={leido ? 'checkmark-done' : 'checkmark'}
                      size={13}
                      color={leido ? '#A7F3D0' : 'rgba(255,255,255,0.85)'}
                    />
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <View style={[estilos.barraEnvio, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={estilos.input}
          value={texto}
          onChangeText={setTexto}
          placeholder="Escribe un mensaje de coordinación..."
          placeholderTextColor={COLORES.textoTenue}
          multiline
        />
        <TouchableOpacity
          style={[estilos.btnEnviar, (!texto.trim() || enviando) && { opacity: 0.5 }]}
          onPress={enviar}
          disabled={!texto.trim() || enviando}
          activeOpacity={0.85}
        >
          <Ionicons name="send" size={18} color={COLORES.blanco} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: COLORES.fondo
  },
  barraVivo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORES.exitoFondo,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.exitoBorde,
    paddingVertical: 7
  },
  dotVivo: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORES.exito
  },
  txtVivo: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46'
  },
  lista: {
    flex: 1
  },
  vacioWrap: {
    alignItems: 'center',
    marginTop: 40,
    gap: 8
  },
  vacio: {
    textAlign: 'center',
    color: COLORES.textoSecundario,
    fontSize: 13
  },
  burbuja: {
    maxWidth: '82%',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 9,
    ...SOMBRAS.tarjeta
  },
  burbujaMia: {
    alignSelf: 'flex-end',
    backgroundColor: COLORES.primario,
    borderBottomRightRadius: 4
  },
  burbujaOtro: {
    alignSelf: 'flex-start',
    backgroundColor: COLORES.tarjeta,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderBottomLeftRadius: 4
  },
  autor: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.primario,
    marginBottom: 2
  },
  contenido: {
    fontSize: 14.5,
    color: COLORES.texto,
    lineHeight: 20
  },
  filaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4
  },
  estado: {
    fontSize: 10,
    color: COLORES.textoTenue,
    fontWeight: '700'
  },
  textoBlanco: {
    color: COLORES.blanco
  },
  barraEnvio: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: COLORES.tarjeta,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    paddingHorizontal: 12,
    paddingTop: 10
  },
  input: {
    flex: 1,
    backgroundColor: COLORES.superficie,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 9,
    maxHeight: 100,
    fontSize: 14.5,
    color: COLORES.texto
  },
  btnEnviar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORES.primario,
    alignItems: 'center',
    justifyContent: 'center',
    ...SOMBRAS.boton
  }
});
