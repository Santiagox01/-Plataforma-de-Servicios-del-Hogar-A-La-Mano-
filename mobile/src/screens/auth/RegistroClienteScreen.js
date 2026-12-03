import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useAuth } from '../../context/AuthContext';
import { BotonPrimario, CampoTexto, TarjetaAviso } from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const ZONAS_MEDELLIN = [
  { nombre: 'El Poblado, Medellín', latitud: 6.2088, longitud: -75.5656 },
  { nombre: 'Laureles, Medellín', latitud: 6.2469, longitud: -75.5961 },
  { nombre: 'Envigado', latitud: 6.1719, longitud: -75.5863 },
  { nombre: 'Belén, Medellín', latitud: 6.2314, longitud: -75.6033 }
];

export default function RegistroClienteScreen() {
  const { registrarCliente } = useAuth();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [ubicacion, setUbicacion] = useState('El Poblado, Medellín');
  const [latitud, setLatitud] = useState(6.2088);
  const [longitud, setLongitud] = useState(-75.5656);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [obteniendoGps, setObteniendoGps] = useState(false);
  const [error, setError] = useState(null);
  const [erroresCampos, setErroresCampos] = useState({});

  async function usarGps() {
    setError(null);
    setObteniendoGps(true);
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (permiso.status !== 'granted') {
        setError('Permiso de ubicación denegado. Selecciona una zona o escribe tu dirección.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      setLatitud(pos.coords.latitude);
      setLongitud(pos.coords.longitude);
      const geo = await Location.reverseGeocodeAsync(pos.coords);
      if (geo?.[0]) {
        const dir = [geo[0].street || geo[0].name, geo[0].district || geo[0].city].filter(Boolean).join(', ');
        if (dir) setUbicacion(dir);
      }
    } catch {
      setError('No fue posible obtener tu GPS actual. Conservamos la zona seleccionada.');
    } finally {
      setObteniendoGps(false);
    }
  }

  async function enviar() {
    setError(null);
    setErroresCampos({});
    if (!aceptaTerminos) {
      setError('Debes aceptar los términos y condiciones para registrarte.');
      return;
    }

    setCargando(true);
    try {
      await registrarCliente({
        nombre: nombre.trim(),
        correo: correo.trim(),
        celular: celular.trim(),
        contrasena,
        ubicacion: ubicacion.trim(),
        latitud,
        longitud,
        aceptaTerminos
      });
    } catch (e) {
      setErroresCampos(e.erroresCampos || {});
      setError(e.mensaje || 'No se pudo completar el registro.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORES.fondo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
        <View style={estilos.heroCard}>
          <View style={estilos.heroIcono}>
            <Ionicons name="shield-checkmark" size={22} color={COLORES.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.heroTitulo}>Cuenta de Cliente</Text>
            <Text style={estilos.heroSub}>
              Cotiza técnicos verificados en Medellín y paga en custodia segura con PayPal.
            </Text>
          </View>
        </View>

        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>1. Tus datos personales</Text>
          <CampoTexto
            etiqueta="Nombre completo"
            icono="person-outline"
            valor={nombre}
            onChangeText={setNombre}
            placeholder="Ej. Carlos Ramírez"
            error={erroresCampos.nombre}
          />
          <CampoTexto
            etiqueta="Correo electrónico"
            icono="mail-outline"
            valor={correo}
            onChangeText={setCorreo}
            placeholder="correo@ejemplo.com"
            keyboardType="email-address"
            error={erroresCampos.correo}
          />
          <CampoTexto
            etiqueta="Número celular"
            icono="call-outline"
            valor={celular}
            onChangeText={setCelular}
            placeholder="3001234567"
            keyboardType="phone-pad"
            error={erroresCampos.celular}
          />
          <CampoTexto
            etiqueta="Contraseña"
            icono="lock-closed-outline"
            valor={contrasena}
            onChangeText={setContrasena}
            placeholder="Mínimo 8 caracteres, una mayúscula y un número"
            secureTextEntry
            error={erroresCampos.contrasena}
          />
        </View>

        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>2. Tu ubicación en el Valle de Aburrá</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.filaZonas}>
            {ZONAS_MEDELLIN.map((z) => {
              const activa = ubicacion === z.nombre;
              return (
                <TouchableOpacity
                  key={z.nombre}
                  style={[estilos.zonaChip, activa && estilos.zonaChipActiva]}
                  onPress={() => {
                    setUbicacion(z.nombre);
                    setLatitud(z.latitud);
                    setLongitud(z.longitud);
                  }}
                >
                  <Ionicons name="location-outline" size={13} color={activa ? COLORES.blanco : COLORES.textoSecundario} />
                  <Text style={[estilos.zonaChipTxt, activa && estilos.zonaChipTxtActiva]}>{z.nombre}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <CampoTexto
            etiqueta="Dirección o barrio"
            icono="map-outline"
            valor={ubicacion}
            onChangeText={setUbicacion}
            placeholder="Ej. Carrera 43A #10, El Poblado"
            error={erroresCampos.ubicacion}
          />

          <View style={estilos.filaGps}>
            <BotonPrimario
              titulo={obteniendoGps ? 'Detectando GPS...' : 'Usar GPS actual'}
              icono="navigate"
              variante="contorno"
              compacto
              cargando={obteniendoGps}
              onPress={usarGps}
            />
            <Text style={estilos.coordsTxt}>
              {Number(latitud).toFixed(4)}, {Number(longitud).toFixed(4)}
            </Text>
          </View>
        </View>

        <View style={estilos.tarjeta}>
          <View style={estilos.filaTerminos}>
            <Switch
              value={aceptaTerminos}
              onValueChange={setAceptaTerminos}
              trackColor={{ true: COLORES.primarioBorde, false: COLORES.borde }}
              thumbColor={aceptaTerminos ? COLORES.primario : COLORES.textoTenue}
            />
            <Text style={estilos.textoTerminos}>
              Acepto los términos, políticas de privacidad y pago en custodia de A La Mano.
            </Text>
          </View>

          <BotonPrimario
            titulo="Crear mi cuenta cliente"
            icono="person-add"
            onPress={enviar}
            cargando={cargando}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: ESPACIADO.md,
    paddingBottom: 32
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.primarioBorde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  heroIcono: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORES.primarioSuave,
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroTitulo: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORES.texto
  },
  heroSub: {
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    marginTop: 2,
    lineHeight: 17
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
  seccion: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 12
  },
  filaZonas: {
    gap: 8,
    marginBottom: 12
  },
  zonaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: RADIOS.pill,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  zonaChipActiva: {
    backgroundColor: COLORES.texto,
    borderColor: COLORES.texto
  },
  zonaChipTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.textoSecundario
  },
  zonaChipTxtActiva: {
    color: COLORES.blanco,
    fontWeight: '700'
  },
  filaGps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  coordsTxt: {
    fontSize: 11.5,
    color: COLORES.textoTenue,
    fontWeight: '600'
  },
  filaTerminos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12
  },
  textoTerminos: {
    flex: 1,
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    lineHeight: 18
  }
});
