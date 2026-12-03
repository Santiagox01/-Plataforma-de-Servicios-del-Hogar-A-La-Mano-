import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buscarProfesionalesApi,
  consultarPerfilProfesionalApi,
  listarCategoriasApi
} from '../../api/profesionalesApi';
import { listarMisSolicitudesApi } from '../../api/solicitudesApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BarraNavegacionInferior,
  BotonPrimario,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const ZONAS_MANUALES = [
  { nombre: 'El Poblado', lat: 6.2088, lng: -75.5695 },
  { nombre: 'Laureles', lat: 6.2447, lng: -75.5950 },
  { nombre: 'Envigado', lat: 6.1719, lng: -75.5863 }
];

const RADIOS_KM = ['10', '25', '50'];

export default function BusquedaScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { token, usuario, cerrarSesion } = useAuth();
  const [categorias, setCategorias] = useState([]);
  const [idCategoriaActiva, setIdCategoriaActiva] = useState('TODOS');
  const [latitud, setLatitud] = useState(usuario?.latitud || 6.2088);
  const [longitud, setLongitud] = useState(usuario?.longitud || -75.5695);
  const [etiquetaUbicacion, setEtiquetaUbicacion] = useState(usuario?.ubicacion || 'El Poblado');
  const [radioKm, setRadioKm] = useState('25');
  const [textoFiltro, setTextoFiltro] = useState('');
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [profesionales, setProfesionales] = useState([]);
  const [solicitudPorPagar, setSolicitudPorPagar] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [solicitandoId, setSolicitandoId] = useState(null);
  const [error, setError] = useState(null);

  const cargarCatalogo = useCallback(async (catsBase, catIdParam, lat, lng, radio) => {
    setError(null);
    setCargando(true);
    try {
      let listaCats = catsBase;
      if (!listaCats || listaCats.length === 0) {
        listaCats = (await listarCategoriasApi()) || [];
        setCategorias(listaCats);
      }

      const numRadio = Number(radio) || 25;
      if (catIdParam === 'TODOS') {
        const respuestas = await Promise.all(
          listaCats.map((cat) =>
            buscarProfesionalesApi(token, {
              categoriaId: cat.idCategoria,
              latitud: lat,
              longitud: lng,
              radioKm: numRadio
            })
              .then((res) => ({ cat, res }))
              .catch(() => ({ cat, res: { resultados: [] } }))
          )
        );
        const mapa = new Map();
        respuestas.forEach(({ cat, res }) => {
          (res?.resultados || []).forEach((pro) => {
            const actual = mapa.get(pro.idProfesional);
            if (!actual) {
              mapa.set(pro.idProfesional, {
                ...pro,
                categoriasTexto: [cat.nombre],
                categoriaPrincipal: cat
              });
            } else {
              if (!actual.categoriasTexto.includes(cat.nombre)) {
                actual.categoriasTexto.push(cat.nombre);
              }
              if (pro.tarifaBase && (!actual.tarifaBase || Number(pro.tarifaBase) < Number(actual.tarifaBase))) {
                actual.tarifaBase = pro.tarifaBase;
              }
            }
          });
        });
        const unificados = Array.from(mapa.values()).sort((a, b) => (a.distanciaKm || 0) - (b.distanciaKm || 0));
        setProfesionales(unificados);
      } else {
        const catObj = listaCats.find((c) => c.idCategoria === catIdParam);
        const res = await buscarProfesionalesApi(token, {
          categoriaId: catIdParam,
          latitud: lat,
          longitud: lng,
          radioKm: numRadio
        });
        const lista = (res?.resultados || []).map((pro) => ({
          ...pro,
          categoriasTexto: catObj ? [catObj.nombre] : [],
          categoriaPrincipal: catObj || null
        }));
        setProfesionales(lista);
      }
    } catch (e) {
      setError(e.mensaje || 'No se pudo cargar el catálogo de profesionales.');
    } finally {
      setCargando(false);
    }
  }, [token]);

  const cargarPendientePago = useCallback(async () => {
    try {
      const sols = await listarMisSolicitudesApi(token);
      const pagable = (sols || []).find((s) => s.puedePagar || s.estadoPago === 'PENDIENTE_APROBACION');
      setSolicitudPorPagar(pagable || null);
    } catch {
      // No bloquea la pantalla principal si falla la consulta auxiliar
    }
  }, [token]);

  useEffect(() => {
    cargarCatalogo(categorias, idCategoriaActiva, latitud, longitud, radioKm);
  }, [idCategoriaActiva, latitud, longitud, radioKm]);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      cargarPendientePago();
    });
    return unsub;
  }, [navigation, cargarPendientePago]);

  async function usarGps() {
    setError(null);
    const permiso = await Location.requestForegroundPermissionsAsync();
    if (permiso.status !== 'granted') {
      setError('Permiso de ubicación denegado. Elige El Poblado, Laureles o Envigado.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({});
    setLatitud(pos.coords.latitude);
    setLongitud(pos.coords.longitude);
    setEtiquetaUbicacion('GPS actual');
    setMostrarFiltros(false);
  }

  async function irASolicitar(pro) {
    setSolicitandoId(pro.idProfesional);
    setError(null);
    try {
      const perfil = await consultarPerfilProfesionalApi(token, pro.idProfesional);
      navigation.navigate('CrearSolicitud', {
        idProfesional: perfil.idProfesional,
        nombreProfesional: perfil.nombre,
        servicios: perfil.servicios || []
      });
    } catch (e) {
      setError(e.mensaje || 'No pudimos abrir el formulario del profesional.');
    } finally {
      setSolicitandoId(null);
    }
  }

  const filtrados = useMemo(() => {
    const q = textoFiltro.trim().toLowerCase();
    if (!q) return profesionales;
    return profesionales.filter((p) => {
      const enNombre = String(p.nombre || '').toLowerCase().includes(q);
      const enZona = String(p.ubicacion || '').toLowerCase().includes(q);
      const enCats = (p.categoriasTexto || []).some((c) => c.toLowerCase().includes(q));
      return enNombre || enZona || enCats;
    });
  }, [profesionales, textoFiltro]);

  const listaCategorias = useMemo(
    () => [{ idCategoria: 'TODOS', nombre: 'Todos' }, ...categorias],
    [categorias]
  );

  return (
    <View style={estilos.pantalla}>
      <StatusBar style="dark" />

      {/* Top Header */}
      <View style={[estilos.topBar, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <View style={estilos.topMarca}>
          <View style={estilos.logoMini}>
            <Ionicons name="construct" size={16} color={COLORES.blanco} />
          </View>
          <View>
            <Text style={estilos.nombreMarca}>A La Mano</Text>
            <TouchableOpacity
              style={estilos.zonaBtn}
              onPress={() => setMostrarFiltros((v) => !v)}
              activeOpacity={0.7}
            >
              <Ionicons name="location" size={12} color={COLORES.primario} />
              <Text style={estilos.zonaTxt} numberOfLines={1}>{etiquetaUbicacion} • {radioKm} km</Text>
              <Ionicons name={mostrarFiltros ? 'chevron-up' : 'chevron-down'} size={12} color={COLORES.textoSecundario} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={estilos.topAcciones}>
          <AvatarIniciales nombre={usuario?.nombre} tamano={34} />
          <TouchableOpacity style={estilos.btnSalir} onPress={cerrarSesion} activeOpacity={0.8}>
            <Ionicons name="log-out-outline" size={18} color={COLORES.primario} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={estilos.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={cargando}
            onRefresh={() => {
              cargarCatalogo(categorias, idCategoriaActiva, latitud, longitud, radioKm);
              cargarPendientePago();
            }}
            tintColor={COLORES.primario}
          />
        }
      >
        {/* Buscador */}
        <View style={estilos.filaBusqueda}>
          <View style={estilos.cajaBuscar}>
            <Ionicons name="search" size={18} color={COLORES.textoTenue} />
            <TextInput
              style={estilos.inputBuscar}
              value={textoFiltro}
              onChangeText={setTextoFiltro}
              placeholder="¿Qué necesitas reparar? (Electricista, plomero...)"
              placeholderTextColor={COLORES.textoTenue}
            />
            {textoFiltro ? (
              <TouchableOpacity onPress={() => setTextoFiltro('')}>
                <Ionicons name="close-circle" size={18} color={COLORES.textoTenue} />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            style={[estilos.btnFiltro, mostrarFiltros && estilos.btnFiltroActivo]}
            onPress={() => setMostrarFiltros((v) => !v)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={mostrarFiltros ? COLORES.blanco : COLORES.primario}
            />
          </TouchableOpacity>
        </View>

        {/* Panel colapsable de zona y radio */}
        {mostrarFiltros ? (
          <View style={estilos.panelFiltros}>
            <Text style={estilos.lblFiltro}>Zona en Medellín y Valle de Aburrá</Text>
            <View style={estilos.filaPills}>
              {ZONAS_MANUALES.map((z) => {
                const activa = etiquetaUbicacion.includes(z.nombre);
                return (
                  <TouchableOpacity
                    key={z.nombre}
                    style={[estilos.pillFiltro, activa && estilos.pillFiltroActiva]}
                    onPress={() => {
                      setLatitud(z.lat);
                      setLongitud(z.lng);
                      setEtiquetaUbicacion(z.nombre);
                    }}
                  >
                    <Text style={[estilos.txtPill, activa && estilos.txtPillActiva]}>{z.nombre}</Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity style={[estilos.pillFiltro, estilos.pillGps]} onPress={usarGps}>
                <Ionicons name="navigate" size={12} color={COLORES.primario} />
                <Text style={estilos.txtGps}>Usar GPS</Text>
              </TouchableOpacity>
            </View>

            <Text style={[estilos.lblFiltro, { marginTop: 10 }]}>Radio de búsqueda</Text>
            <View style={estilos.filaPills}>
              {RADIOS_KM.map((r) => {
                const activo = radioKm === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[estilos.pillFiltro, activo && estilos.pillFiltroActiva]}
                    onPress={() => setRadioKm(r)}
                  >
                    <Text style={[estilos.txtPill, activo && estilos.txtPillActiva]}>{r} km</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

        {/* Banner directo PayPal si hay solicitud pendiente por pagar */}
        {solicitudPorPagar ? (
          <TouchableOpacity
            style={estilos.bannerPayPal}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('PagoServicio', { idSolicitud: solicitudPorPagar.idSolicitud })}
          >
            <View style={estilos.iconoPayPal}>
              <Ionicons name="card" size={20} color={COLORES.blanco} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.bannerPayPalTitulo}>
                Solicitud #{solicitudPorPagar.idSolicitud} lista para pagar en PayPal
              </Text>
              <Text style={estilos.bannerPayPalSub}>
                {solicitudPorPagar.nombreCategoria} • ${Number(solicitudPorPagar.precioFinal || solicitudPorPagar.precioEstimado).toLocaleString('es-CO')} COP + garantía
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORES.paypalOscuro} />
          </TouchableOpacity>
        ) : null}

        {/* Banner de confianza */}
        <View style={estilos.bannerConfianza}>
          <View style={estilos.escudoConfianza}>
            <Ionicons name="shield-checkmark" size={20} color={COLORES.exito} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.tituloConfianza}>Profesionales 100% Verificados</Text>
            <Text style={estilos.subConfianza}>
              Cédula y certificados validados • Pago protegido en custodia PayPal
            </Text>
          </View>
        </View>

        {/* Categorías circulares con íconos */}
        <View style={estilos.cabeceraSeccion}>
          <Text style={estilos.tituloSeccion}>Categorías</Text>
          <Text style={estilos.contadorTxt}>{filtrados.length} disponible(s)</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.carruselCats}
        >
          {listaCategorias.map((cat) => {
            const activa = idCategoriaActiva === cat.idCategoria;
            const meta = obtenerMetaCategoria(cat.nombre);
            return (
              <TouchableOpacity
                key={String(cat.idCategoria)}
                style={estilos.itemCat}
                onPress={() => setIdCategoriaActiva(cat.idCategoria)}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    estilos.circuloCat,
                    { backgroundColor: activa ? COLORES.primario : meta.fondo, borderColor: activa ? COLORES.primario : COLORES.borde }
                  ]}
                >
                  <Ionicons
                    name={meta.icono}
                    size={22}
                    color={activa ? COLORES.blanco : meta.color}
                  />
                </View>
                <Text style={[estilos.lblCat, activa && estilos.lblCatActiva]} numberOfLines={1}>
                  {cat.nombre}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Feed de profesionales verificados */}
        <View style={estilos.cabeceraSeccion}>
          <Text style={estilos.tituloSeccion}>Profesionales Cercanos</Text>
          <Text style={estilos.subSeccionDer}>Ordenados por distancia</Text>
        </View>

        {cargando ? (
          <View style={estilos.estadoCentro}>
            <ActivityIndicator size="large" color={COLORES.primario} />
            <Text style={estilos.txtCentro}>Buscando técnicos verificados cercanos...</Text>
          </View>
        ) : filtrados.length === 0 ? (
          <View style={estilos.tarjetaVacia}>
            <Ionicons name="search-outline" size={34} color={COLORES.textoTenue} />
            <Text style={estilos.vacioTitulo}>Sin profesionales en esta categoría o radio</Text>
            <Text style={estilos.vacioSub}>
              Prueba seleccionando "Todos", ampliando a 50 km o limpiando tu búsqueda.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <BotonPrimario
                titulo="Ver todos"
                compacto
                onPress={() => {
                  setTextoFiltro('');
                  setIdCategoriaActiva('TODOS');
                }}
              />
              {radioKm !== '50' ? (
                <BotonPrimario
                  titulo="Ampliar a 50 km"
                  variante="contorno"
                  compacto
                  onPress={() => setRadioKm('50')}
                />
              ) : null}
            </View>
          </View>
        ) : (
          filtrados.map((pro) => (
            <View key={pro.idProfesional} style={estilos.cardPro}>
              <View style={estilos.cardProTop}>
                <AvatarIniciales nombre={pro.nombre} tamano={54} verificado />
                <View style={{ flex: 1 }}>
                  <View style={estilos.filaNombre}>
                    <Text style={estilos.nombrePro} numberOfLines={1}>{pro.nombre}</Text>
                    <View style={estilos.pillVerificado}>
                      <View style={estilos.dotVerificado} />
                      <Text style={estilos.txtVerificado}>Verificado</Text>
                    </View>
                  </View>

                  <Text style={estilos.especialidadPro} numberOfLines={1}>
                    {(pro.categoriasTexto || []).join(' • ') || 'Servicios del hogar'}
                  </Text>

                  <View style={estilos.filaRating}>
                    <Ionicons name="star" size={14} color="#F59E0B" />
                    <Text style={estilos.ratingNum}>
                      {Number(pro.calificacionPromedio || 0).toFixed(1)}
                    </Text>
                    <Text style={estilos.resenasTxt}>({pro.totalResenas || 0} reseñas)</Text>
                  </View>
                </View>
              </View>

              <View style={estilos.filaTags}>
                <View style={estilos.tagNeutral}>
                  <Ionicons name="location-outline" size={13} color={COLORES.primario} />
                  <Text style={estilos.tagNeutralTxt}>
                    {pro.distanciaKm ? `${pro.distanciaKm} km • ` : ''}{pro.ubicacion}
                  </Text>
                </View>
                <View style={estilos.tagUrgencia}>
                  <Ionicons name="flash" size={12} color={COLORES.primario} />
                  <Text style={estilos.tagUrgenciaTxt}>Atiende Urgencias</Text>
                </View>
              </View>

              <View style={estilos.divisorCard} />

              <View style={estilos.cardProPie}>
                <View>
                  <Text style={estilos.tarifaLabel}>Tarifa base desde</Text>
                  <Text style={estilos.tarifaPrecio}>
                    {pro.tarifaBase ? `$${Number(pro.tarifaBase).toLocaleString('es-CO')}` : 'Consultar'}
                    {pro.tarifaBase ? <Text style={estilos.tarifaUnidad}> COP</Text> : null}
                  </Text>
                </View>

                <View style={estilos.botonesPie}>
                  <TouchableOpacity
                    style={estilos.btnSecundarioMini}
                    onPress={() => navigation.navigate('PerfilProfesional', { idProfesional: pro.idProfesional })}
                    activeOpacity={0.8}
                  >
                    <Text style={estilos.btnSecundarioTxt}>Ver Perfil</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={estilos.btnPrimarioMini}
                    onPress={() => irASolicitar(pro)}
                    disabled={solicitandoId === pro.idProfesional}
                    activeOpacity={0.85}
                  >
                    {solicitandoId === pro.idProfesional ? (
                      <ActivityIndicator size="small" color={COLORES.blanco} />
                    ) : (
                      <Text style={estilos.btnPrimarioTxt}>Solicitar</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <BarraNavegacionInferior rol="CLIENTE" activa="Busqueda" navigation={navigation} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: COLORES.fondo
  },
  topBar: {
    backgroundColor: COLORES.tarjeta,
    paddingHorizontal: ESPACIADO.md,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  topMarca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  logoMini: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORES.primario,
    alignItems: 'center',
    justifyContent: 'center',
    ...SOMBRAS.boton
  },
  nombreMarca: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORES.texto
  },
  zonaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1
  },
  zonaTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.textoSecundario,
    maxWidth: 185
  },
  topAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  btnSalir: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORES.primarioSuave,
    borderWidth: 1,
    borderColor: COLORES.primarioBorde,
    alignItems: 'center',
    justifyContent: 'center'
  },
  scroll: {
    padding: ESPACIADO.md,
    paddingBottom: 24
  },
  filaBusqueda: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12
  },
  cajaBuscar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.pill,
    borderWidth: 1,
    borderColor: COLORES.borde,
    paddingHorizontal: 14,
    gap: 8,
    ...SOMBRAS.tarjeta
  },
  inputBuscar: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORES.texto
  },
  btnFiltro: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORES.tarjeta,
    borderWidth: 1,
    borderColor: COLORES.borde,
    alignItems: 'center',
    justifyContent: 'center',
    ...SOMBRAS.tarjeta
  },
  btnFiltroActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  panelFiltros: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 13,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  lblFiltro: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORES.textoSecundario,
    marginBottom: 7
  },
  filaPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  },
  pillFiltro: {
    borderRadius: RADIOS.pill,
    borderWidth: 1,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    paddingHorizontal: 11,
    paddingVertical: 6
  },
  pillFiltroActiva: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  pillGps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.primarioSuave,
    borderColor: COLORES.primarioBorde
  },
  txtPill: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORES.texto
  },
  txtPillActiva: {
    color: COLORES.blanco,
    fontWeight: '800'
  },
  txtGps: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORES.primario
  },
  bannerPayPal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORES.paypalSuave,
    borderWidth: 1.5,
    borderColor: COLORES.paypalBorde,
    borderRadius: RADIOS.md,
    padding: 12,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  iconoPayPal: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORES.paypal,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bannerPayPalTitulo: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORES.paypalOscuro
  },
  bannerPayPalSub: {
    fontSize: 12,
    color: COLORES.paypal,
    fontWeight: '600',
    marginTop: 1
  },
  bannerConfianza: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORES.exitoFondo,
    borderWidth: 1,
    borderColor: COLORES.exitoBorde,
    borderRadius: RADIOS.md,
    padding: 12,
    marginBottom: 16
  },
  escudoConfianza: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORES.blanco,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tituloConfianza: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46'
  },
  subConfianza: {
    fontSize: 11.5,
    color: '#047857',
    marginTop: 1
  },
  cabeceraSeccion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  tituloSeccion: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto
  },
  contadorTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORES.primario
  },
  subSeccionDer: {
    fontSize: 12,
    color: COLORES.textoSecundario
  },
  carruselCats: {
    gap: 14,
    paddingBottom: 16
  },
  itemCat: {
    alignItems: 'center',
    width: 68
  },
  circuloCat: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    ...SOMBRAS.tarjeta
  },
  lblCat: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORES.textoSecundario,
    marginTop: 6,
    textAlign: 'center'
  },
  lblCatActiva: {
    color: COLORES.primario,
    fontWeight: '800'
  },
  estadoCentro: {
    alignItems: 'center',
    paddingVertical: 32
  },
  txtCentro: {
    marginTop: 10,
    fontSize: 13,
    color: COLORES.textoSecundario
  },
  tarjetaVacia: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 24,
    alignItems: 'center'
  },
  vacioTitulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginTop: 8,
    textAlign: 'center'
  },
  vacioSub: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    textAlign: 'center',
    marginTop: 4
  },
  cardPro: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    borderWidth: 1,
    borderColor: COLORES.borde,
    padding: 15,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  cardProTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start'
  },
  filaNombre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  nombrePro: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORES.texto,
    flex: 1
  },
  pillVerificado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORES.exitoFondo,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4
  },
  dotVerificado: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORES.exito
  },
  txtVerificado: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORES.exito
  },
  especialidadPro: {
    fontSize: 13,
    color: COLORES.textoSecundario,
    marginTop: 2
  },
  filaRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4
  },
  ratingNum: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORES.texto
  },
  resenasTxt: {
    fontSize: 12,
    color: COLORES.textoSecundario
  },
  filaTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 11
  },
  tagNeutral: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  tagNeutralTxt: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORES.textoSecundario
  },
  tagUrgencia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORES.primarioSuave,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4
  },
  tagUrgenciaTxt: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORES.primario
  },
  divisorCard: {
    height: 1,
    backgroundColor: COLORES.borde,
    marginVertical: 12
  },
  cardProPie: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  tarifaLabel: {
    fontSize: 11,
    color: COLORES.textoSecundario
  },
  tarifaPrecio: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORES.texto
  },
  tarifaUnidad: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORES.textoSecundario
  },
  botonesPie: {
    flexDirection: 'row',
    gap: 8
  },
  btnSecundarioMini: {
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORES.tarjeta
  },
  btnSecundarioTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORES.texto
  },
  btnPrimarioMini: {
    backgroundColor: COLORES.primario,
    borderRadius: RADIOS.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minWidth: 82,
    alignItems: 'center',
    ...SOMBRAS.boton
  },
  btnPrimarioTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORES.blanco
  }
});
