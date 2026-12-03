import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import { listarCategoriasApi } from '../../api/profesionalesApi';
import { useAuth } from '../../context/AuthContext';
import {
  BotonPrimario,
  CampoTexto,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const ZONAS_MEDELLIN = [
  { nombre: 'Laureles, Medellín', latitud: 6.2469, longitud: -75.5961 },
  { nombre: 'El Poblado, Medellín', latitud: 6.2088, longitud: -75.5656 },
  { nombre: 'Envigado', latitud: 6.1719, longitud: -75.5863 },
  { nombre: 'Bello', latitud: 6.3373, longitud: -75.5579 }
];

export default function RegistroProfesionalScreen() {
  const { registrarProfesional } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [categoriasIds, setCategoriasIds] = useState([]);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [ubicacion, setUbicacion] = useState('Laureles, Medellín');
  const [latitud, setLatitud] = useState(6.2469);
  const [longitud, setLongitud] = useState(-75.5961);
  const [documentoIdentidad, setDocumentoIdentidad] = useState(null);
  const [certificaciones, setCertificaciones] = useState([]);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [obteniendoGps, setObteniendoGps] = useState(false);
  const [error, setError] = useState(null);
  const [erroresCampos, setErroresCampos] = useState({});

  useEffect(() => {
    listarCategoriasApi().then((lista) => setCategorias(lista || [])).catch(() => {});
  }, []);

  function alternarCategoria(id) {
    setCategoriasIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function seleccionarDocumentoIdentidad() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'application/pdf'],
      copyToCacheDirectory: true
    });
    if (!res.canceled && res.assets?.length) {
      setDocumentoIdentidad(res.assets[0]);
    }
  }

  async function agregarCertificacion() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'application/pdf'],
      copyToCacheDirectory: true
    });
    if (!res.canceled && res.assets?.length) {
      setCertificaciones((prev) => [...prev, res.assets[0]]);
    }
  }

  async function usarGps() {
    setError(null);
    setObteniendoGps(true);
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (permiso.status !== 'granted') {
        setError('Permiso de ubicación denegado. Selecciona tu zona manualmente.');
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
      setError('No fue posible leer el GPS actual. Conservamos la zona elegida.');
    } finally {
      setObteniendoGps(false);
    }
  }

  async function enviar() {
    setError(null);
    setErroresCampos({});

    if (!categoriasIds.length) {
      setError('Selecciona al menos una categoría de servicio.');
      return;
    }
    if (!documentoIdentidad) {
      setError('Debes adjuntar tu documento de identidad (JPG, PNG o PDF).');
      return;
    }
    if (!aceptaTerminos) {
      setError('Debes aceptar los términos y condiciones para continuar.');
      return;
    }

    setCargando(true);
    try {
      await registrarProfesional({
        nombre: nombre.trim(),
        correo: correo.trim(),
        celular: celular.trim(),
        contrasena,
        ubicacion: ubicacion.trim(),
        latitud,
        longitud,
        categoriasIds,
        aceptaTerminos,
        documentoIdentidad,
        certificaciones
      });
    } catch (e) {
      setErroresCampos(e.erroresCampos || {});
      setError(e.mensaje || 'No se pudo completar el registro profesional.');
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
            <Ionicons name="construct" size={22} color={COLORES.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.heroTitulo}>Únete como Profesional Verificado</Text>
            <Text style={estilos.heroSub}>
              Recibe solicitudes directas, chatea en tiempo real y asegura tus pagos con custodia PayPal.
            </Text>
          </View>
        </View>

        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>1. Datos personales y zona base</Text>
          <CampoTexto
            etiqueta="Nombre completo"
            icono="person-outline"
            valor={nombre}
            onChangeText={setNombre}
            placeholder="Ej. Juan Pérez"
            error={erroresCampos.nombre}
          />
          <CampoTexto
            etiqueta="Correo electrónico"
            icono="mail-outline"
            valor={correo}
            onChangeText={setCorreo}
            placeholder="tecnico@alamano.co"
            keyboardType="email-address"
            error={erroresCampos.correo}
          />
          <CampoTexto
            etiqueta="Celular"
            icono="call-outline"
            valor={celular}
            onChangeText={setCelular}
            placeholder="3109876543"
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
            etiqueta="Ubicación base"
            icono="map-outline"
            valor={ubicacion}
            onChangeText={setUbicacion}
            placeholder="Ej. Laureles, Medellín"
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
          <Text style={estilos.seccion}>2. Especialidades ofrecidas</Text>
          <View style={estilos.gridCats}>
            {categorias.map((c) => {
              const activa = categoriasIds.includes(c.idCategoria);
              const meta = obtenerMetaCategoria(c.nombre);
              return (
                <TouchableOpacity
                  key={c.idCategoria}
                  style={[estilos.catChip, activa && { backgroundColor: meta.fondo, borderColor: meta.color }]}
                  onPress={() => alternarCategoria(c.idCategoria)}
                >
                  <Ionicons name={meta.icono} size={15} color={activa ? meta.color : COLORES.textoSecundario} />
                  <Text style={[estilos.catChipTxt, activa && { color: meta.color, fontWeight: '800' }]}>
                    {c.nombre}
                  </Text>
                  {activa ? <Ionicons name="checkmark-circle" size={15} color={meta.color} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>3. Verificación en Supabase Storage</Text>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[estilos.dropzone, documentoIdentidad && estilos.dropzoneCargada]}
            onPress={seleccionarDocumentoIdentidad}
          >
            <Ionicons
              name={documentoIdentidad ? 'checkmark-circle' : 'cloud-upload-outline'}
              size={24}
              color={documentoIdentidad ? COLORES.exito : COLORES.primario}
            />
            <View style={{ flex: 1 }}>
              <Text style={estilos.dropzoneTitulo}>
                {documentoIdentidad ? 'Documento adjuntado' : 'Adjuntar cédula / identidad (obligatorio)'}
              </Text>
              <Text style={estilos.dropzoneSub} numberOfLines={1}>
                {documentoIdentidad ? documentoIdentidad.name : 'Formatos permitidos: JPG, PNG o PDF'}
              </Text>
            </View>
          </TouchableOpacity>

          <BotonPrimario
            titulo={`Agregar certificación técnica (${certificaciones.length})`}
            icono="ribbon-outline"
            variante="contorno"
            compacto
            onPress={agregarCertificacion}
          />

          {certificaciones.length > 0 ? (
            <View style={estilos.listaCerts}>
              {certificaciones.map((cert, idx) => (
                <View key={`${cert.name}-${idx}`} style={estilos.certItem}>
                  <Ionicons name="document-text-outline" size={15} color={COLORES.textoSecundario} />
                  <Text style={estilos.certNombre} numberOfLines={1}>{cert.name}</Text>
                  <TouchableOpacity
                    onPress={() => setCertificaciones((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Ionicons name="close-circle" size={17} color={COLORES.peligro} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}

          <View style={estilos.filaTerminos}>
            <Switch
              value={aceptaTerminos}
              onValueChange={setAceptaTerminos}
              trackColor={{ true: COLORES.primarioBorde, false: COLORES.borde }}
              thumbColor={aceptaTerminos ? COLORES.primario : COLORES.textoTenue}
            />
            <Text style={estilos.textoTerminos}>
              Declaro que mi documentación es verídica y acepto la verificación administrativa previa.
            </Text>
          </View>

          <BotonPrimario
            titulo="Enviar solicitud de registro"
            icono="shield-checkmark"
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
    fontSize: 16.5,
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
  gridCats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIOS.pill,
    borderWidth: 1.5,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  catChipTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORES.textoSecundario
  },
  dropzone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORES.primarioBorde,
    backgroundColor: COLORES.primarioSuave,
    borderRadius: RADIOS.md,
    padding: 14,
    marginBottom: 10
  },
  dropzoneCargada: {
    borderColor: COLORES.exitoBorde,
    backgroundColor: COLORES.exitoFondo,
    borderStyle: 'solid'
  },
  dropzoneTitulo: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORES.texto
  },
  dropzoneSub: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  listaCerts: {
    marginTop: 8,
    gap: 6
  },
  certItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORES.borde
  },
  certNombre: {
    flex: 1,
    fontSize: 12.5,
    color: COLORES.texto
  },
  filaTerminos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    marginBottom: 12
  },
  textoTerminos: {
    flex: 1,
    fontSize: 12.5,
    color: COLORES.textoSecundario,
    lineHeight: 18
  }
});
