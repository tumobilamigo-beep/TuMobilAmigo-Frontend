// ==========================================
// COMPONENTE: GATEWAY DE AUTENTICACIÓN (src/components/AuthGateway.jsx)
// ==========================================
import { useState, useEffect } from 'react';
import { retrieveLaunchParams } from '@telegram-apps/sdk-react';
import { callEdgeFunction } from '../services/api';

export default function AuthGateway() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const authenticate = async () => {
      try {
        // 1. Obtener el initData de Telegram
        const { initDataRaw } = retrieveLaunchParams();
        
        if (!initDataRaw) {
          throw new Error("No se detectó Telegram. Abre la app desde el bot.");
        }

        // 2. Llamar a la Edge Function auth-webapp que creamos en el backend
        const response = await callEdgeFunction('auth-webapp', {
          initData: initDataRaw
        });

        if (response.success) {
          setUserData(response);
        } else {
          setError(response.error);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    authenticate();
  }, []);

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}>Cargando Tu Mobil Amigo... 🚗</div>;
  if (error) return <div style={{ padding: 20, textAlign: 'center', color: 'red' }}>Error: {error}</div>;

  // Si el usuario ya está registrado
  if (userData?.is_registered) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <h2>Bienvenido de nuevo, {userData.user.nombre}</h2>
        <p>Rol: {userData.user.tipo_usuario}</p>
        <p>(Aquí irá el menú principal y el mapa)</p>
      </div>
    );
  }

  // Si el usuario es nuevo (NO está registrado)
  return (
    <div style={{ padding: 20 }}>
      <h2>¡Hola, {userData?.telegram_data?.first_name}!</h2>
      <p>Vamos a crear tu cuenta en Tu Mobil Amigo.</p>
      <p>(Aquí irá el formulario de registro que haremos en el siguiente paso)</p>
    </div>
  );
}