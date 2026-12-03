import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  eliminarMetodoPagoApi,
  listarMetodosPagoApi,
  obtenerConfigPagosApi,
  registrarMetodoPagoApi,
  registrarMetodoPayPalApi
} from '../../api/pagosApi';
import { useAuth } from '../../context/AuthContext';
import {
  BarraNavegacionInferior,
  BotonPrimario,
  CampoTexto,
  TarjetaAviso
} from '../../components/ComponentesComunes';
import { COLORES, ESPACIADO, RADIOS, SOMBRAS } from '../../theme/tema';

const TIPOS_TARJETA = [
  { codigo: 'TARJETA_CREDITO', etiqueta: 'Tarjeta Crédito' },
  { codigo: 'TARJETA_DEBITO', etiqueta: 'Tarjeta Débito' }
];

export default function MetodosPagoScreen({ navigation }) {
  const { token, usuario } = useAuth();
  const [config, setConfig] = useState({ pasarelaActiva: 'paypal', requiereAprobacionExterna: true });
  const [metodos, setMetodos] = useState([]);
  const [tipo, setTipo] = useState('TARJETA_CREDITO');
  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [cvv, setCvv] = useState('');
  const [mesVencimiento, setMesVencimiento] = useState('12');
  const [anioVencimiento, setAnioVencimiento] = useState('2028');
  const [titular, setTitular] = useState('');
  const [aliasPayPal, setAliasPayPal] = useState(usuario?.correo || '');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  async function cargar() {
    setError(null);
    try {
      const [cfg, lista] = await Promise.all([
        obtenerConfigPagosApi(token),
        listarMetodosPagoApi(token)
      ]);
      if (cfg) {
        setConfig(cfg);
      }
      setMetodos(lista || []);
    } catch (e) {
      setError(e.mensaje || 'No se pudieron cargar tus métodos de pago.');
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function agregarTarjeta() {
    setError(null);
    setExito(null);
    setCargando(true);
    try {
      const creado = await registrarMetodoPagoApi(token, {
        numeroTarjeta,
        cvv,
        mesVencimiento: Number(mesVencimiento),
        anioVencimiento: Number(anioVencimiento),
        tipo,
        titular
      });
      setMetodos((prev) => [creado, ...prev]);
      setNumeroTarjeta('');
      setCvv('');
      setTitular('');
      setExito(`Tarjeta ${creado.resumen} guardada de forma tokenizada.`);
    } catch (e) {
      setError(e.mensaje || 'La pasarela rechazó el método de pago.');
    } finally {
      setCargando(false);
    }
  }

  async function vincularPayPal() {
    setError(null);
    setExito(null);
    setCargando(true);
    try {
      const creado = await registrarMetodoPayPalApi(token, aliasPayPal);
      setExito(`Método ${creado.resumen} listo para tus pagos.`);
      await cargar();
    } catch (e) {
      setError(e.mensaje || 'No fue posible vincular el método PayPal.');
    } finally {
      setCargando(false);
    }
  }

  async function eliminar(idMetodoPago) {
    setError(null);
    try {
      await eliminarMetodoPagoApi(token, idMetodoPago);
      setMetodos((prev) => prev.filter((m) => m.idMetodoPago !== idMetodoPago));
    } catch (e) {
      setError(e.mensaje || 'No fue posible eliminar el método de pago.');
    }
  }

  const esPayPal = Boolean(config?.requiereAprobacionExterna);
  const tienePayPal = metodos.some((m) => m.tipo === 'PAYPAL');

  return (
    <View style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenedor}>
        {error ? <TarjetaAviso tipo="error" mensaje={error} /> : null}
        {exito ? <TarjetaAviso tipo="exito" mensaje={exito} /> : null}

        {esPayPal ? (
          <View style={estilos.tarjeta}>
            <TarjetaAviso
              tipo="paypal"
              titulo="Pasarela activa: PayPal Sandbox"
              mensaje="Con PayPal no necesitas guardar números de tarjetas ni CVV en A La Mano. Apruebas cada pago directamente en PayPal Sandbox."
            />
            {!tienePayPal ? (
              <>
                <CampoTexto
                  etiqueta="Correo o alias PayPal (referencia)"
                  valor={aliasPayPal}
                  onChangeText={setAliasPayPal}
                  placeholder="comprador@personal.example.com"
                  keyboardType="email-address"
                  icono="mail-outline"
                />
                <BotonPrimario
                  titulo="Vincular referencia PayPal"
                  icono="card"
                  variante="paypal"
                  onPress={vincularPayPal}
                  cargando={cargando}
                />
              </>
            ) : (
              <TarjetaAviso tipo="exito" mensaje="Tu cuenta PayPal está lista para pagar solicitudes en custodia." />
            )}
          </View>
        ) : (
          <View style={estilos.tarjeta}>
            <TarjetaAviso
              tipo="info"
              titulo="Modo offline / simulado"
              mensaje="Los datos de tarjeta se envían a la pasarela y solo se conserva el token seguro."
            />
            <Text style={estilos.titulo}>Agregar tarjeta</Text>
            <View style={estilos.fila}>
              {TIPOS_TARJETA.map((t) => (
                <TouchableOpacity
                  key={t.codigo}
                  style={[estilos.chip, tipo === t.codigo && estilos.chipActivo]}
                  onPress={() => setTipo(t.codigo)}
                >
                  <Text style={[estilos.textoChip, tipo === t.codigo && estilos.textoChipActivo]}>{t.etiqueta}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <CampoTexto etiqueta="Titular" valor={titular} onChangeText={setTitular} />
            <CampoTexto etiqueta="Número de tarjeta" valor={numeroTarjeta} onChangeText={setNumeroTarjeta} keyboardType="numeric" />
            <CampoTexto etiqueta="CVV" valor={cvv} onChangeText={setCvv} keyboardType="numeric" secureTextEntry />
            <View style={estilos.fila}>
              <View style={{ flex: 1 }}>
                <CampoTexto etiqueta="Mes" valor={mesVencimiento} onChangeText={setMesVencimiento} keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <CampoTexto etiqueta="Año" valor={anioVencimiento} onChangeText={setAnioVencimiento} keyboardType="numeric" />
              </View>
            </View>
            <BotonPrimario titulo="Guardar tarjeta" onPress={agregarTarjeta} cargando={cargando} />
          </View>
        )}

        <View style={estilos.tarjeta}>
          <Text style={estilos.titulo}>Métodos registrados ({metodos.length})</Text>
          {metodos.length === 0 ? (
            <Text style={estilos.texto}>No tienes métodos de pago registrados.</Text>
          ) : (
            metodos.map((m) => (
              <View key={m.idMetodoPago} style={estilos.itemMetodo}>
                <View style={estilos.icoMetodo}>
                  <Ionicons name="card" size={18} color={COLORES.paypal} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.resumen}>{m.resumen}</Text>
                  <Text style={estilos.texto}>{m.titular}</Text>
                </View>
                <TouchableOpacity onPress={() => eliminar(m.idMetodoPago)}>
                  <Ionicons name="trash-outline" size={18} color={COLORES.peligro} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <BarraNavegacionInferior rol={usuario?.rol} activa="MetodosPago" navigation={navigation} />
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
    marginBottom: 12,
    ...SOMBRAS.tarjeta
  },
  titulo: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORES.texto,
    marginBottom: 10
  },
  fila: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10
  },
  chip: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORES.borde,
    borderRadius: RADIOS.sm,
    paddingVertical: 9,
    alignItems: 'center'
  },
  chipActivo: {
    backgroundColor: COLORES.primario,
    borderColor: COLORES.primario
  },
  textoChip: {
    fontSize: 13,
    color: COLORES.texto,
    fontWeight: '600'
  },
  textoChipActivo: {
    color: COLORES.blanco,
    fontWeight: '800'
  },
  itemMetodo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.borde
  },
  icoMetodo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORES.paypalSuave,
    alignItems: 'center',
    justifyContent: 'center'
  },
  resumen: {
    fontWeight: '800',
    fontSize: 14,
    color: COLORES.texto
  },
  texto: {
    fontSize: 12.5,
    color: COLORES.textoSecundario
  }
});
