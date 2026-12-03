import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { configurarTarifaApi, listarMisServiciosApi } from '../../api/tarifasApi';
import { useAuth } from '../../context/AuthContext';
import {
  BarraNavegacionInferior,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso,
  obtenerMetaCategoria
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

export default function ConfigurarTarifasScreen({ navigation }) {
  const { token, usuario } = useAuth();
  const [servicios, setServicios] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [tarifaBase, setTarifaBase] = useState('');
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  async function cargar() {
    setError(null);
    try {
      const lista = await listarMisServiciosApi(token);
      setServicios(lista || []);
      if (lista?.length) {
        seleccionar(lista[0]);
      }
    } catch (e) {
      setError(e.mensaje || 'No se pudieron cargar tus categorías.');
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  function seleccionar(srv) {
    setSeleccionado(srv);
    setTarifaBase(srv.tarifaBase ? String(srv.tarifaBase) : '');
    setPrecioMin(srv.precioMin ? String(srv.precioMin) : '');
    setPrecioMax(srv.precioMax ? String(srv.precioMax) : '');
  }

  async function guardar() {
    if (!seleccionado) return;
    setError(null);
    setExito(null);
    setCargando(true);
    try {
      const actualizado = await configurarTarifaApi(token, {
        idCategoria: seleccionado.idCategoria,
        tarifaBase: Number(tarifaBase),
        precioMin: Number(precioMin),
        precioMax: Number(precioMax)
      });
      setServicios((prev) => prev.map((s) => (s.idServicio === actualizado.idServicio ? actualizado : s)));
      setSeleccionado(actualizado);
      setExito(`Tarifa actualizada para ${actualizado.nombreCategoria}.`);
    } catch (e) {
      setError(e.mensaje || 'No se pudo guardar la tarifa.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenedor}>
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
        {exito ? <TarjetaAviso tipo="exito" mensaje={exito} /> : null}

        <View style={estilos.tarjeta}>
          <Text style={estilos.titulo}>Categoría de oficio</Text>
          <View style={estilos.filaChips}>
            {servicios.map((srv) => {
              const activo = seleccionado?.idServicio === srv.idServicio;
              const meta = obtenerMetaCategoria(srv.nombreCategoria);
              return (
                <TouchableOpacity
                  key={srv.idServicio}
                  style={[estilos.chip, activo && estilos.chipActivo]}
                  onPress={() => seleccionar(srv)}
                >
                  <Ionicons name={meta.icono} size={14} color={activo ? COLORES.blanco : meta.color} />
                  <Text style={[estilos.textoChip, activo && estilos.textoChipActivo]}>
                    {srv.nombreCategoria} {srv.tarifaConfigurada ? '✓' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <CampoTexto etiqueta="Tarifa base (COP)" valor={tarifaBase} onChangeText={setTarifaBase} keyboardType="numeric" icono="cash-outline" />
          <CampoTexto etiqueta="Precio mínimo (COP)" valor={precioMin} onChangeText={setPrecioMin} keyboardType="numeric" icono="arrow-down-outline" />
          <CampoTexto etiqueta="Precio máximo con urgencia (COP)" valor={precioMax} onChangeText={setPrecioMax} keyboardType="numeric" icono="arrow-up-outline" />

          <BotonPrimario titulo="Guardar rango tarifario" icono="save-outline" onPress={guardar} cargando={cargando} />
        </View>
      </ScrollView>

      <BarraNavegacionInferior rol={usuario?.rol} activa="ConfigurarTarifas" navigation={navigation} />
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
    flexGrow: 1
  },
  tarjeta: {
    backgroundColor: COLORES.tarjeta,
    borderRadius: RADIOS.lg,
    padding: ESPACIADO.md,
    borderWidth: 1,
    borderColor: COLORES.borde,
    ...SOMBRAS.tarjeta
  },
  titulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  filaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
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
    color: COLORES.texto,
    fontSize: 13,
    fontWeight: '700'
  },
  textoChipActivo: {
    color: COLORES.blanco,
    fontWeight: '800'
  }
});
