import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { obtenerCotizacionApi } from '../../api/tarifasApi';
import { crearSolicitudApi } from '../../api/solicitudesApi';
import { useAuth } from '../../context/AuthContext';
import {
  AvatarIniciales,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function CrearSolicitudScreen({ route, navigation }) {
  const { token } = useAuth();
  const { nombreProfesional, servicios = [] } = route.params;
  const [servicioSeleccionado, setServicioSeleccionado] = useState(servicios[0] || null);
  const [descripcion, setDescripcion] = useState('');
  const [esUrgente, setEsUrgente] = useState(false);
  const [fotos, setFotos] = useState([]);
  const [cotizacion, setCotizacion] = useState(null);
  const [errorCotizacion, setErrorCotizacion] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!servicioSeleccionado) return;
    setErrorCotizacion(null);
    obtenerCotizacionApi(token, servicioSeleccionado.idServicio, esUrgente)
      .then(setCotizacion)
      .catch((e) => {
        setCotizacion(null);
        setErrorCotizacion(e.mensaje || 'No se pudo calcular el precio estimado.');
      });
  }, [servicioSeleccionado, esUrgente, token]);

  async function agregarFoto() {
    if (fotos.length >= 3) {
      setError('Puedes adjuntar máximo 3 fotografías por solicitud.');
      return;
    }
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png'],
      copyToCacheDirectory: true
    });
    if (!res.canceled && res.assets?.length) {
      setFotos((prev) => [...prev, res.assets[0]]);
    }
  }

  function quitarFoto(indice) {
    setFotos((prev) => prev.filter((_, idx) => idx !== indice));
  }

  async function enviarSolicitud() {
    if (!servicioSeleccionado) return;
    setError(null);
    setCargando(true);
    try {
      const creada = await crearSolicitudApi(token, {
        idServicio: servicioSeleccionado.idServicio,
        descripcion,
        esUrgente,
        fotos
      });
      navigation.replace('DetalleSolicitud', { idSolicitud: creada.idSolicitud });
    } catch (e) {
      setError(e.mensaje || 'No fue posible enviar la solicitud.');
    } finally {
      setCargando(false);
    }
  }

  const totalInformativo = cotizacion
    ? Number(cotizacion.precioEstimado || 0) + Number(cotizacion.tasaGarantiaInformativa || 0)
    : null;

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <View style={estilos.headerPro}>
        <AvatarIniciales nombre={nombreProfesional} tamano={46} verificado />
        <View style={{ flex: 1 }}>
          <Text style={estilos.lblPara}>Nueva solicitud para</Text>
          <Text style={estilos.tituloPro}>{nombreProfesional}</Text>
        </View>
      </View>

      {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}

      <View style={estilos.tarjeta}>
        <Text style={estilos.etiqueta}>1. Categoría del servicio</Text>
        <View style={estilos.filaChips}>
          {servicios.map((srv) => {
            const activo = servicioSeleccionado?.idServicio === srv.idServicio;
            const meta = obtenerMetaCategoria(srv.nombreCategoria);
            return (
              <TouchableOpacity
                key={srv.idServicio}
                style={[estilos.chip, activo && estilos.chipActivo]}
                onPress={() => setServicioSeleccionado(srv)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={meta.icono}
                  size={15}
                  color={activo ? COLORES.blanco : meta.color}
                />
                <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>
                  {srv.nombreCategoria}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <CampoTexto
          etiqueta="2. ¿Qué daño necesitas reparar?"
          valor={descripcion}
          onChangeText={setDescripcion}
          placeholder="Ej. Cortocircuito en toma de cocina con olor a quemado..."
          multiline
          icono="document-text-outline"
        />

        <View style={[estilos.cajaUrgencia, esUrgente && estilos.cajaUrgenciaActiva]}>
          <View style={estilos.icoRayo}>
            <Ionicons name="flash" size={18} color={COLORES.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={estilos.etiquetaSwitch}>Servicio de Urgencia (+30%)</Text>
            <Text style={estilos.subSwitch}>Atención prioritaria acotada al tope máximo</Text>
          </View>
          <Switch
            value={esUrgente}
            onValueChange={setEsUrgente}
            trackColor={{ false: '#CBD5E1', true: COLORES.primarioBorde }}
            thumbColor={esUrgente ? COLORES.primario : '#F8FAFC'}
          />
        </View>
      </View>

      <View style={estilos.cardCotizacion}>
        <View style={estilos.cotizacionHead}>
          <Ionicons name="shield-checkmark" size={16} color={COLORES.paypalOscuro} />
          <Text style={estilos.cotizacionTag}>DESGLOSE DE COTIZACIÓN EN VIVO</Text>
        </View>
        {errorCotizacion ? (
          <TarjetaAviso tipo="alerta" mensaje={errorCotizacion} />
        ) : cotizacion ? (
          <View>
            <View style={estilos.filaLinea}>
              <Text style={estilos.lineaTxt}>Tarifa estimada profesional</Text>
              <Text style={estilos.lineaVal}>${Number(cotizacion.precioEstimado).toLocaleString('es-CO')} COP</Text>
            </View>
            <View style={estilos.filaLinea}>
              <Text style={estilos.lineaTxt}>Garantía A La Mano (al pagar)</Text>
              <Text style={estilos.lineaVal}>${Number(cotizacion.tasaGarantiaInformativa).toLocaleString('es-CO')} COP</Text>
            </View>
            <View style={estilos.divisor} />
            <View style={estilos.filaLinea}>
              <Text style={estilos.totalTxt}>Total estimado en custodia</Text>
              <Text style={estilos.totalVal}>${Number(totalInformativo).toLocaleString('es-CO')} COP</Text>
            </View>
            <Text style={estilos.detalle}>{cotizacion.detalleCalculo}</Text>
            <Text style={estilos.detalle}>
              Rango configurado: ${Number(cotizacion.precioMin).toLocaleString('es-CO')} – ${Number(cotizacion.precioMax).toLocaleString('es-CO')} COP
            </Text>
          </View>
        ) : (
          <Text style={estilos.detalle}>Calculando cotización desde el servidor...</Text>
        )}
      </View>

      <View style={estilos.tarjeta}>
        <Text style={estilos.etiqueta}>3. Evidencia fotográfica (opcional, máx. 3)</Text>
        <BotonPrimario
          titulo={`Adjuntar foto del daño (${fotos.length}/3)`}
          icono="camera-outline"
          variante="contorno"
          onPress={agregarFoto}
        />
        {fotos.map((f, idx) => (
          <View key={idx} style={estilos.filaFoto}>
            <Ionicons name="image-outline" size={16} color={COLORES.textoSecundario} />
            <Text style={estilos.nombreFoto} numberOfLines={1}>{f.name || `Foto ${idx + 1}`}</Text>
            <TouchableOpacity onPress={() => quitarFoto(idx)}>
              <Text style={estilos.quitar}>Quitar</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <BotonPrimario
        titulo="Enviar solicitud al profesional"
        icono="send"
        onPress={enviarSolicitud}
        cargando={cargando}
      />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    padding: ESPACIADO.md,
    backgroundColor: COLORES.fondo,
    paddingBottom: 28
  },
  headerPro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORES.borde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  lblPara: {
    fontSize: 11.5,
    color: COLORES.textoSecundario,
    fontWeight: '600'
  },
  tituloPro: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORES.texto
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
  etiqueta: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  filaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.2,
    borderColor: COLORES.borde,
    backgroundColor: COLORES.superficie,
    borderRadius: RADIOS.pill,
    paddingHorizontal: 13,
    paddingVertical: 7
  },
  chipActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  textoChip: {
    fontSize: 13,
    color: COLORES.texto,
    fontWeight: '700'
  },
  textoChipActivo: {
    color: COLORES.blanco,
    fontWeight: '800'
  },
  cajaUrgencia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORES.superficie,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.md,
    padding: 12,
    marginTop: 4
  },
  cajaUrgenciaActiva: {
    backgroundColor: COLORES.primarioSuave,
    borderColor: COLORES.primarioBorde
  },
  icoRayo: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center'
  },
  etiquetaSwitch: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORES.texto
  },
  subSwitch: {
    fontSize: 11.5,
    color: COLORES.textoSecundario
  },
  cardCotizacion: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1.5,
    borderColor: COLORES.paypalBorde,
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  cotizacionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10
  },
  cotizacionTag: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORES.paypalOscuro,
    letterSpacing: 0.4
  },
  filaLinea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5
  },
  lineaTxt: {
    fontSize: 13,
    color: COLORES.textoSecundario
  },
  lineaVal: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORES.texto
  },
  divisor: {
    height: 1,
    backgroundColor: COLORES.borde,
    marginVertical: 9
  },
  totalTxt: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto
  },
  totalVal: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORES.primario
  },
  detalle: {
    fontSize: 12,
    color: COLORES.textoSecundario,
    marginTop: 6
  },
  filaFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  nombreFoto: {
    flex: 1,
    color: COLORES.texto,
    fontSize: 13
  },
  quitar: {
    color: COLORES.peligro,
    fontWeight: '700',
    fontSize: 13
  }
});
