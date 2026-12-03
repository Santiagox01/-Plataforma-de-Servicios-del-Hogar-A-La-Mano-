import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { BotonPrimario, CampoTexto, TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const CUENTAS_DEMO = [
  { etiqueta: 'Cliente', sub: 'Carlos R.', correo: 'carlos.cliente@alamano.co', clave: 'Cliente123', icono: 'person' },
  { etiqueta: 'Profesional', sub: 'Juan P.', correo: 'juan.electricista@alamano.co', clave: 'Profesional1', icono: 'construct' },
  { etiqueta: 'Admin', sub: 'Panel', correo: 'admin@alamano.co', clave: 'Admin1234', icono: 'shield-checkmark' }
];

export default function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { iniciarSesion } = useAuth();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mostrarDemo, setMostrarDemo] = useState(true);
  const [error, setError] = useState(null);
  const [esRestriccion, setEsRestriccion] = useState(false);

  async function autenticar(emailTarget, passTarget) {
    setError(null);
    setEsRestriccion(false);
    setCargando(true);
    try {
      await iniciarSesion(emailTarget.trim(), passTarget);
    } catch (e) {
      setEsRestriccion(e.estado === 403 || e.estado === 423);
      setError(e.mensaje || 'No fue posible iniciar sesión.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORES.fondo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={estilos.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[estilos.hero, { paddingTop: Math.max(insets.top, 20) + 18 }]}>
          <View style={estilos.logoWrap}>
            <Ionicons name="construct" size={28} color={COLORES.primario} />
          </View>
          <Text style={estilos.tituloMarca}>A La Mano</Text>
          <Text style={estilos.subtituloMarca}>
            Servicios del hogar verificados en Medellín
          </Text>
          <View style={estilos.pillEnVivo}>
            <View style={estilos.dotVerde} />
            <Text style={estilos.pillTxt}>Railway + PayPal Sandbox activos</Text>
          </View>
        </View>

        <View style={estilos.cuerpo}>
          <View style={estilos.tarjeta}>
            <Text style={estilos.tituloSeccion}>Iniciar sesión</Text>
            <Text style={estilos.subSeccion}>Ingresa con tu cuenta de cliente, técnico o administrador</Text>

            {error ? (
              <TarjetaAviso
                tipo={esRestriccion ? 'alerta' : 'error'}
                titulo={esRestriccion ? 'Acceso restringido' : 'No pudimos validar tus datos'}
                mensaje={error}
              />
            ) : null}

            <CampoTexto
              etiqueta="Correo electrónico"
              valor={correo}
              onChangeText={setCorreo}
              placeholder="usuario@alamano.co"
              keyboardType="email-address"
              icono="mail-outline"
            />
            <CampoTexto
              etiqueta="Contraseña"
              valor={contrasena}
              onChangeText={setContrasena}
              placeholder="Tu contraseña"
              secureTextEntry
              icono="lock-closed-outline"
            />
            <BotonPrimario
              titulo="Ingresar a la plataforma"
              icono="arrow-forward"
              onPress={() => autenticar(correo, contrasena)}
              cargando={cargando}
            />

            <TouchableOpacity
              style={estilos.demoToggle}
              onPress={() => setMostrarDemo((v) => !v)}
              activeOpacity={0.7}
            >
              <Ionicons name="flash-outline" size={15} color={COLORES.primario} />
              <Text style={estilos.demoToggleTxt}>
                {mostrarDemo ? 'Ocultar acceso rápido demo' : 'Mostrar acceso rápido demo'}
              </Text>
            </TouchableOpacity>

            {mostrarDemo ? (
              <View style={estilos.demoGrid}>
                {CUENTAS_DEMO.map((c) => (
                  <TouchableOpacity
                    key={c.correo}
                    style={estilos.demoChip}
                    disabled={cargando}
                    onPress={() => {
                      setCorreo(c.correo);
                      setContrasena(c.clave);
                      autenticar(c.correo, c.clave);
                    }}
                    activeOpacity={0.8}
                  >
                    <Ionicons name={c.icono} size={16} color={COLORES.primario} />
                    <Text style={estilos.demoTitulo}>{c.etiqueta}</Text>
                    <Text style={estilos.demoSub}>{c.sub}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>

          <Text style={estilos.textoRegistro}>¿Nuevo en A La Mano? Crea tu cuenta:</Text>
          <View style={estilos.filaRegistro}>
            <TouchableOpacity
              style={estilos.cardRegistro}
              onPress={() => navigation.navigate('RegistroCliente')}
              activeOpacity={0.85}
            >
              <View style={[estilos.icoReg, { backgroundColor: COLORES.primarioSuave }]}>
                <Ionicons name="person-add-outline" size={20} color={COLORES.primario} />
              </View>
              <Text style={estilos.tituloReg}>Soy Cliente</Text>
              <Text style={estilos.subReg}>Buscar y contratar técnicos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={estilos.cardRegistro}
              onPress={() => navigation.navigate('RegistroProfesional')}
              activeOpacity={0.85}
            >
              <View style={[estilos.icoReg, { backgroundColor: COLORES.exitoFondo }]}>
                <Ionicons name="briefcase-outline" size={20} color={COLORES.exito} />
              </View>
              <Text style={estilos.tituloReg}>Soy Profesional</Text>
              <Text style={estilos.subReg}>Ofrecer servicios verificados</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingBottom: 28
  },
  hero: {
    backgroundColor: COLORES.primario,
    paddingHorizontal: ESPACIADO.lg,
    paddingBottom: 48,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    alignItems: 'center'
  },
  logoWrap: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORES.blanco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...SOMBRAS.elevada
  },
  tituloMarca: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORES.blanco,
    letterSpacing: -0.5
  },
  subtituloMarca: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 4,
    textAlign: 'center'
  },
  pillEnVivo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIOS.pill,
    marginTop: 12
  },
  dotVerde: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
    marginRight: 7
  },
  pillTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORES.blanco
  },
  cuerpo: {
    paddingHorizontal: ESPACIADO.md,
    marginTop: -26
  },
  tarjeta: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md + 2,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.elevada
  },
  tituloSeccion: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORES.texto
  },
  subSeccion: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    marginTop: 2,
    marginBottom: 14
  },
  demoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 6,
    gap: 5
  },
  demoToggleTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORES.primario
  },
  demoGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6
  },
  demoChip: {
    flex: 1,
    backgroundColor: COLORES.superficie,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.sm,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center'
  },
  demoTitulo: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 4
  },
  demoSub: {
    fontSize: 10,
    color: COLORES.textoSecundario
  },
  textoRegistro: {
    textAlign: 'center',
    color: COLORES.textoSecundario,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10
  },
  filaRegistro: {
    flexDirection: 'row',
    gap: 10
  },
  cardRegistro: {
    flex: 1,
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 13,
    ...SOMBRAS.tarjeta
  },
  icoReg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8
  },
  tituloReg: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.texto
  },
  subReg: {
    fontSize: 11,
    color: COLORES.textoSecundario,
    marginTop: 2
  }
});
