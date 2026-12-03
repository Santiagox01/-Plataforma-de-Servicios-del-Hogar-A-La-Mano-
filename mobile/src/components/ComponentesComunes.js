import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../theme/tema';

const PALETAS_AVATAR = [
  { bg: '#FFE4E6', fg: '#BE123C' },
  { bg: '#E0F2FE', fg: '#0369A1' },
  { bg: '#D1FAE5', fg: '#047857' },
  { bg: '#EDE9FE', fg: '#6D28D9' },
  { bg: '#FEF3C7', fg: '#B45309' }
];

const METAS_CATEGORIA = {
  todos: { icono: 'grid', color: COLORES.primario, fondo: COLORES.primarioSuave },
  electricidad: { icono: 'flash', color: '#D97706', fondo: '#FFFBEB' },
  plomeria: { icono: 'water', color: '#0284C7', fondo: '#F0F9FF' },
  gas: { icono: 'flame', color: '#EA580C', fondo: '#FFF7ED' },
  cerrajeria: { icono: 'key', color: '#4F46E5', fondo: '#EEF2FF' },
  carpinteria: { icono: 'hammer', color: '#059669', fondo: '#ECFDF5' }
};

export function obtenerMetaCategoria(nombre) {
  const limpio = String(nombre || 'todos')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (limpio.includes('todo')) return METAS_CATEGORIA.todos;
  if (limpio.includes('electr')) return METAS_CATEGORIA.electricidad;
  if (limpio.includes('plom')) return METAS_CATEGORIA.plomeria;
  if (limpio.includes('gas')) return METAS_CATEGORIA.gas;
  if (limpio.includes('cerraj')) return METAS_CATEGORIA.cerrajeria;
  if (limpio.includes('carpint')) return METAS_CATEGORIA.carpinteria;
  return { icono: 'construct', color: COLORES.primario, fondo: COLORES.primarioSuave };
}

export function BotonPrimario({
  titulo,
  onPress,
  cargando = false,
  variante = 'primario',
  deshabilitado = false,
  icono = null,
  compacto = false
}) {
  const configuracion = {
    primario: { bg: COLORES.primario, texto: COLORES.blanco, borde: COLORES.primario, sombra: SOMBRAS.boton },
    secundario: { bg: COLORES.texto, texto: COLORES.blanco, borde: COLORES.texto, sombra: SOMBRAS.tarjeta },
    exito: { bg: COLORES.exito, texto: COLORES.blanco, borde: COLORES.exito, sombra: SOMBRAS.tarjeta },
    peligro: { bg: COLORES.peligro, texto: COLORES.blanco, borde: COLORES.peligro, sombra: null },
    paypal: { bg: COLORES.paypal, texto: COLORES.blanco, borde: COLORES.paypalOscuro, sombra: SOMBRAS.tarjeta },
    contorno: { bg: COLORES.tarjeta, texto: COLORES.primario, borde: COLORES.primarioBorde, sombra: null },
    suave: { bg: COLORES.superficie, texto: COLORES.texto, borde: COLORES.borde, sombra: null },
    ghost: { bg: 'transparent', texto: COLORES.textoSecundario, borde: 'transparent', sombra: null }
  }[variante] || { bg: COLORES.primario, texto: COLORES.blanco, borde: COLORES.primario, sombra: SOMBRAS.boton };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      style={[
        estilos.boton,
        compacto && estilos.botonCompacto,
        { backgroundColor: configuracion.bg, borderColor: configuracion.borde },
        configuracion.sombra,
        (cargando || deshabilitado) && estilos.botonDeshabilitado
      ]}
      onPress={onPress}
      disabled={cargando || deshabilitado}
    >
      {cargando ? (
        <ActivityIndicator color={configuracion.texto} size="small" />
      ) : (
        <View style={estilos.contenidoBoton}>
          {icono ? (
            <Ionicons
              name={icono}
              size={compacto ? 15 : 18}
              color={configuracion.texto}
              style={{ marginRight: 7 }}
            />
          ) : null}
          <Text style={[estilos.textoBoton, compacto && estilos.textoBotonCompacto, { color: configuracion.texto }]}>
            {titulo}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function CampoTexto({
  etiqueta,
  valor,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  error = null,
  multiline = false,
  icono = null,
  editable = true
}) {
  const [oculto, setOculto] = useState(Boolean(secureTextEntry));

  return (
    <View style={estilos.grupoCampo}>
      {etiqueta ? <Text style={estilos.etiqueta}>{etiqueta}</Text> : null}
      <View
        style={[
          estilos.cajaInput,
          multiline && estilos.cajaInputMultilinea,
          error && estilos.inputError,
          !editable && { opacity: 0.7 }
        ]}
      >
        {icono ? (
          <Ionicons
            name={icono}
            size={18}
            color={COLORES.textoTenue}
            style={[estilos.iconoInput, multiline && { marginTop: 12 }]}
          />
        ) : null}
        <TextInput
          style={[estilos.input, multiline && estilos.inputMultilinea]}
          value={valor}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORES.textoTenue}
          secureTextEntry={secureTextEntry && oculto}
          keyboardType={keyboardType}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
          multiline={multiline}
          editable={editable}
        />
        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setOculto((v) => !v)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={estilos.btnOjo}
          >
            <Ionicons
              name={oculto ? 'eye-outline' : 'eye-off-outline'}
              size={19}
              color={COLORES.textoSecundario}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={estilos.textoError}>{error}</Text> : null}
    </View>
  );
}

export function TarjetaAviso({ tipo = 'info', titulo, mensaje }) {
  const mapaEstilos = {
    alerta: { bg: COLORES.alertaFondo, borde: COLORES.alertaBorde, color: '#92400E', icono: 'warning' },
    exito: { bg: COLORES.exitoFondo, borde: COLORES.exitoBorde, color: '#065F46', icono: 'checkmark-circle' },
    error: { bg: COLORES.peligroFondo, borde: COLORES.peligroBorde, color: '#991B1B', icono: 'alert-circle' },
    info: { bg: COLORES.primarioSuave, borde: COLORES.primarioBorde, color: COLORES.primarioOscuro, icono: 'information-circle' },
    paypal: { bg: COLORES.paypalSuave, borde: COLORES.paypalBorde, color: COLORES.paypalOscuro, icono: 'shield-checkmark' }
  };
  const esquema = mapaEstilos[tipo] || mapaEstilos.info;

  return (
    <View style={[estilos.aviso, { backgroundColor: esquema.bg, borderColor: esquema.borde }]}>
      <Ionicons name={esquema.icono} size={20} color={esquema.color} style={{ marginRight: 10, marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        {titulo ? <Text style={[estilos.avisoTitulo, { color: esquema.color }]}>{titulo}</Text> : null}
        <Text style={[estilos.avisoMensaje, { color: esquema.color }]}>{mensaje}</Text>
      </View>
    </View>
  );
}

export function AvatarIniciales({ nombre, tamano = 48, verificado = false, colorFondo = null }) {
  const texto = String(nombre || 'A L')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  let suma = 0;
  for (let i = 0; i < (nombre || '').length; i += 1) {
    suma += nombre.charCodeAt(i);
  }
  const paleta = PALETAS_AVATAR[suma % PALETAS_AVATAR.length];
  const bg = colorFondo || paleta.bg;
  const fg = colorFondo ? COLORES.blanco : paleta.fg;

  return (
    <View style={{ width: tamano, height: tamano, position: 'relative' }}>
      <View
        style={{
          width: tamano,
          height: tamano,
          borderRadius: tamano / 2,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderColor: 'rgba(15, 23, 42, 0.08)'
        }}
      >
        <Text style={{ fontSize: Math.max(13, Math.round(tamano * 0.36)), fontWeight: '800', color: fg }}>
          {texto || 'AM'}
        </Text>
      </View>
      {verificado ? (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: Math.max(16, Math.round(tamano * 0.36)),
            height: Math.max(16, Math.round(tamano * 0.36)),
            borderRadius: 999,
            backgroundColor: COLORES.exito,
            borderWidth: 2,
            borderColor: COLORES.blanco,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Ionicons name="checkmark" size={Math.max(10, Math.round(tamano * 0.22))} color={COLORES.blanco} />
        </View>
      ) : null}
    </View>
  );
}

export function BadgeEstado({ estado, texto }) {
  const clave = String(estado || '').toUpperCase();
  const mapa = {
    PENDIENTE: { bg: '#FFFBEB', fg: '#B45309', br: '#FDE68A' },
    PENDIENTE_VERIFICACION: { bg: '#FFFBEB', fg: '#B45309', br: '#FDE68A' },
    PENDIENTE_APROBACION: { bg: COLORES.paypalSuave, fg: COLORES.paypalOscuro, br: COLORES.paypalBorde },
    ABIERTO: { bg: '#FFFBEB', fg: '#B45309', br: '#FDE68A' },
    ACEPTADA: { bg: '#EFF6FF', fg: '#1D4ED8', br: '#BFDBFE' },
    EN_CAMINO: { bg: '#EFF6FF', fg: '#1D4ED8', br: '#BFDBFE' },
    EN_PROGRESO: { bg: COLORES.indigoFondo, fg: COLORES.indigo, br: '#C7D2FE' },
    RETENIDO: { bg: COLORES.paypalSuave, fg: COLORES.paypalOscuro, br: COLORES.paypalBorde },
    FINALIZADA: { bg: COLORES.exitoFondo, fg: '#047857', br: COLORES.exitoBorde },
    PAGADA: { bg: COLORES.exitoFondo, fg: '#047857', br: COLORES.exitoBorde },
    LIBERADO: { bg: COLORES.exitoFondo, fg: '#047857', br: COLORES.exitoBorde },
    VERIFICADO: { bg: COLORES.exitoFondo, fg: '#047857', br: COLORES.exitoBorde },
    RESUELTO: { bg: COLORES.exitoFondo, fg: '#047857', br: COLORES.exitoBorde },
    CERRADO: { bg: '#F1F5F9', fg: '#475569', br: '#CBD5E1' },
    DESCARTADO: { bg: '#F1F5F9', fg: '#475569', br: '#CBD5E1' },
    CANCELADA: { bg: '#F1F5F9', fg: '#475569', br: '#CBD5E1' },
    CANCELADO: { bg: '#F1F5F9', fg: '#475569', br: '#CBD5E1' },
    EN_DISPUTA: { bg: COLORES.peligroFondo, fg: COLORES.peligro, br: COLORES.peligroBorde },
    RECHAZADA: { bg: COLORES.peligroFondo, fg: COLORES.peligro, br: COLORES.peligroBorde },
    RECHAZADO: { bg: COLORES.peligroFondo, fg: COLORES.peligro, br: COLORES.peligroBorde },
    REEMBOLSADO: { bg: '#EEF2FF', fg: COLORES.indigo, br: '#C7D2FE' }
  }[clave] || { bg: '#F1F5F9', fg: '#334155', br: COLORES.borde };

  return (
    <View style={[estilos.badgePill, { backgroundColor: mapa.bg, borderColor: mapa.br }]}>
      <Text style={[estilos.badgePillTxt, { color: mapa.fg }]}>{texto || clave.replace(/_/g, ' ')}</Text>
    </View>
  );
}

export function EncabezadoRol({ usuario, onCerrarSesion, subtitulo = null }) {
  const insets = useSafeAreaInsets();
  const rolEtiqueta = {
    CLIENTE: 'Cliente',
    PROFESIONAL: 'Profesional',
    ADMINISTRADOR: 'Administrador'
  }[usuario?.rol] || usuario?.rol;

  return (
    <View style={[estilos.encabezadoWrap, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
      <View style={estilos.encabezado}>
        <View style={estilos.marcaIcono}>
          <Ionicons name="construct" size={18} color={COLORES.blanco} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilos.nombreEncabezado} numberOfLines={1}>
            Hola, {usuario?.nombre?.split(' ')[0] || 'Usuario'}
          </Text>
          <Text style={estilos.rolEncabezado} numberOfLines={1}>
            {subtitulo || `${rolEtiqueta} • ${usuario?.correo || ''}`}
          </Text>
        </View>
        <AvatarIniciales nombre={usuario?.nombre} tamano={36} verificado={usuario?.estadoVerificacion === 'VERIFICADO'} />
        <TouchableOpacity style={estilos.botonSalirIco} onPress={onCerrarSesion} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color={COLORES.primario} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const TABS_POR_ROL = {
  CLIENTE: [
    { ruta: 'Busqueda', etiqueta: 'Explorar', icono: 'compass' },
    { ruta: 'MisSolicitudes', etiqueta: 'Solicitudes', icono: 'document-text' },
    { ruta: 'MetodosPago', etiqueta: 'Pagos', icono: 'card' },
    { ruta: 'Soporte', etiqueta: 'Soporte', icono: 'headset' }
  ],
  PROFESIONAL: [
    { ruta: 'PanelProfesional', etiqueta: 'Inicio', icono: 'home' },
    { ruta: 'MisSolicitudes', etiqueta: 'Solicitudes', icono: 'briefcase' },
    { ruta: 'ConfigurarTarifas', etiqueta: 'Tarifas', icono: 'pricetag' },
    { ruta: 'Soporte', etiqueta: 'Soporte', icono: 'headset' }
  ],
  ADMINISTRADOR: [
    { ruta: 'PendientesVerificacion', etiqueta: 'Verificar', icono: 'shield-checkmark' },
    { ruta: 'ColaReportes', etiqueta: 'Reportes', icono: 'flag' },
    { ruta: 'BandejaSoporteAdmin', etiqueta: 'Soporte', icono: 'headset' }
  ]
};

export function BarraNavegacionInferior({ rol, activa, navigation }) {
  const insets = useSafeAreaInsets();
  const tabs = TABS_POR_ROL[rol];
  if (!tabs || !navigation) return null;

  return (
    <View style={[estilos.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {tabs.map((tab) => {
        const esActiva = activa === tab.ruta;
        return (
          <TouchableOpacity
            key={tab.ruta}
            activeOpacity={0.75}
            style={estilos.tabItem}
            onPress={() => {
              if (!esActiva) {
                navigation.navigate(tab.ruta);
              }
            }}
          >
            <View style={[estilos.tabIconPill, esActiva && estilos.tabIconPillActiva]}>
              <Ionicons
                name={esActiva ? tab.icono : `${tab.icono}-outline`}
                size={20}
                color={esActiva ? COLORES.primario : COLORES.textoSecundario}
              />
            </View>
            <Text style={[estilos.tabTexto, esActiva && estilos.tabTextoActiva]} numberOfLines={1}>
              {tab.etiqueta}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  boton: {
    borderRadius: RADIOS.md,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5
  },
  botonCompacto: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIOS.sm,
    marginVertical: 2
  },
  contenidoBoton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center'
  },
  botonDeshabilitado: {
    opacity: 0.55
  },
  textoBoton: {
    fontSize: 15,
    fontWeight: '700'
  },
  textoBotonCompacto: {
    fontSize: 13
  },
  grupoCampo: {
    marginBottom: 12
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.texto,
    marginBottom: 6
  },
  cajaInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.superficie,
    borderWidth: 1.2,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.sm,
    paddingHorizontal: 12
  },
  cajaInputMultilinea: {
    alignItems: 'flex-start'
  },
  iconoInput: {
    marginRight: 8
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORES.texto
  },
  inputMultilinea: {
    minHeight: 84,
    textAlignVertical: 'top'
  },
  btnOjo: {
    paddingLeft: 8
  },
  inputError: {
    borderColor: COLORES.peligro
  },
  textoError: {
    color: COLORES.peligro,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '600'
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: RADIOS.md,
    padding: 13,
    marginBottom: 12
  },
  avisoTitulo: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2
  },
  avisoMensaje: {
    fontSize: 13,
    lineHeight: 19
  },
  badgePill: {
    borderWidth: 1,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start'
  },
  badgePillTxt: {
    fontSize: 11,
    fontWeight: '800'
  },
  encabezadoWrap: {
    backgroundColor: COLORES.tarjeta,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde,
    paddingHorizontal: ESPACIADO.md,
    paddingBottom: 12
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  marcaIcono: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORES.primario,
    alignItems: 'center',
    justifyContent: 'center',
    ...SOMBRAS.boton
  },
  nombreEncabezado: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORES.texto
  },
  rolEncabezado: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 1
  },
  botonSalirIco: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORES.primarioSuave,
    borderWidth: 1,
    borderColor: COLORES.primarioBorde,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORES.tarjeta,
    borderTopWidth: 1,
    borderTopColor: COLORES.borde,
    paddingTop: 8,
    paddingHorizontal: 8,
    ...SOMBRAS.elevada
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabIconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: RADIOS.pill
  },
  tabIconPillActiva: {
    backgroundColor: COLORES.primarioSuave
  },
  tabTexto: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  tabTextoActiva: {
    color: COLORES.primario,
    fontWeight: '800'
  }
});
