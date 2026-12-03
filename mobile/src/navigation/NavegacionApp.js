import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { COLORES } from '../theme/tema';

import LoginScreen from '../screens/auth/LoginScreen';
import RegistroClienteScreen from '../screens/auth/RegistroClienteScreen';
import RegistroProfesionalScreen from '../screens/auth/RegistroProfesionalScreen';
import BusquedaScreen from '../screens/cliente/BusquedaScreen';
import ResultadosScreen from '../screens/cliente/ResultadosScreen';
import PerfilProfesionalScreen from '../screens/cliente/PerfilProfesionalScreen';
import CrearSolicitudScreen from '../screens/cliente/CrearSolicitudScreen';
import ResenaScreen from '../screens/cliente/ResenaScreen';
import MetodosPagoScreen from '../screens/cliente/MetodosPagoScreen';
import PagoServicioScreen from '../screens/cliente/PagoServicioScreen';
import PanelProfesionalScreen from '../screens/profesional/PanelProfesionalScreen';
import ConfigurarTarifasScreen from '../screens/profesional/ConfigurarTarifasScreen';
import MisSolicitudesScreen from '../screens/comun/MisSolicitudesScreen';
import DetalleSolicitudScreen from '../screens/comun/DetalleSolicitudScreen';
import ChatScreen from '../screens/comun/ChatScreen';
import ReportarUsuarioScreen from '../screens/comun/ReportarUsuarioScreen';
import SoporteScreen from '../screens/comun/SoporteScreen';
import PendientesVerificacionScreen from '../screens/admin/PendientesVerificacionScreen';
import DetalleVerificacionScreen from '../screens/admin/DetalleVerificacionScreen';
import ColaReportesScreen from '../screens/admin/ColaReportesScreen';
import DetalleReporteAdminScreen from '../screens/admin/DetalleReporteAdminScreen';
import BandejaSoporteAdminScreen from '../screens/admin/BandejaSoporteAdminScreen';

const Stack = createNativeStackNavigator();

export default function NavegacionApp() {
  const { token, usuario, cargandoInicial } = useAuth();

  if (cargandoInicial) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORES.fondo }}>
        <ActivityIndicator size="large" color={COLORES.primario} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORES.tarjeta },
          headerTintColor: COLORES.texto,
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: COLORES.fondo }
        }}
      >
        {!token || !usuario ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="RegistroCliente" component={RegistroClienteScreen} options={{ title: 'Crear cuenta cliente' }} />
            <Stack.Screen name="RegistroProfesional" component={RegistroProfesionalScreen} options={{ title: 'Registro profesional' }} />
          </>
        ) : usuario.rol === 'CLIENTE' ? (
          <>
            <Stack.Screen name="Busqueda" component={BusquedaScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Resultados" component={ResultadosScreen} options={{ title: 'Profesionales cercanos' }} />
            <Stack.Screen name="PerfilProfesional" component={PerfilProfesionalScreen} options={{ title: 'Perfil profesional' }} />
            <Stack.Screen name="CrearSolicitud" component={CrearSolicitudScreen} options={{ title: 'Solicitar servicio' }} />
            <Stack.Screen name="MisSolicitudes" component={MisSolicitudesScreen} options={{ title: 'Mis solicitudes' }} />
            <Stack.Screen name="DetalleSolicitud" component={DetalleSolicitudScreen} options={{ title: 'Detalle de solicitud' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat en tiempo real' }} />
            <Stack.Screen name="Resena" component={ResenaScreen} options={{ title: 'Calificar servicio' }} />
            <Stack.Screen name="MetodosPago" component={MetodosPagoScreen} options={{ title: 'Pagos y PayPal' }} />
            <Stack.Screen name="PagoServicio" component={PagoServicioScreen} options={{ title: 'Pago en custodia PayPal' }} />
            <Stack.Screen name="ReportarUsuario" component={ReportarUsuarioScreen} options={{ title: 'Reportar problema' }} />
            <Stack.Screen name="Soporte" component={SoporteScreen} options={{ title: 'Ayuda y soporte' }} />
          </>
        ) : usuario.rol === 'PROFESIONAL' ? (
          <>
            <Stack.Screen name="PanelProfesional" component={PanelProfesionalScreen} options={{ headerShown: false }} />
            <Stack.Screen name="MisSolicitudes" component={MisSolicitudesScreen} options={{ title: 'Bandeja de solicitudes' }} />
            <Stack.Screen name="DetalleSolicitud" component={DetalleSolicitudScreen} options={{ title: 'Detalle de solicitud' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat en tiempo real' }} />
            <Stack.Screen name="ConfigurarTarifas" component={ConfigurarTarifasScreen} options={{ title: 'Mis tarifas' }} />
            <Stack.Screen name="PerfilProfesional" component={PerfilProfesionalScreen} options={{ title: 'Perfil profesional' }} />
            <Stack.Screen name="PagoServicio" component={PagoServicioScreen} options={{ title: 'Comprobante de pago' }} />
            <Stack.Screen name="ReportarUsuario" component={ReportarUsuarioScreen} options={{ title: 'Reportar cliente' }} />
            <Stack.Screen name="Soporte" component={SoporteScreen} options={{ title: 'Ayuda y soporte' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="PendientesVerificacion" component={PendientesVerificacionScreen} options={{ headerShown: false }} />
            <Stack.Screen name="DetalleVerificacion" component={DetalleVerificacionScreen} options={{ title: 'Revisar expediente' }} />
            <Stack.Screen name="ColaReportes" component={ColaReportesScreen} options={{ title: 'Cola de reportes' }} />
            <Stack.Screen name="DetalleReporteAdmin" component={DetalleReporteAdminScreen} options={{ title: 'Resolver reporte' }} />
            <Stack.Screen name="BandejaSoporteAdmin" component={BandejaSoporteAdminScreen} options={{ title: 'Bandeja de soporte' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
