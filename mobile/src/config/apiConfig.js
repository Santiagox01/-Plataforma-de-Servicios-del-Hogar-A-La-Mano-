/**
 * Único punto de configuración de la URL base del backend REST.
 *
 * Por defecto apunta al despliegue en producción en Railway para que cualquier
 * compañero pueda abrir la app con `git pull` + `npx expo start --tunnel` sin
 * necesitar un archivo `.env`.
 *
 * Para usar un backend local, define `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080`
 * (emulador Android) o `http://localhost:8080` (simulador iOS / web local).
 */
const URL_POR_DEFECTO = 'https://plataforma-de-servicios-del-hogar-a-la-mano-production.up.railway.app';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || URL_POR_DEFECTO).replace(/\/+$/, '');
