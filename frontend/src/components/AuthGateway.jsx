// ==========================================
// COMPONENTE: GATEWAY DE AUTENTICACIÓN (src/components/AuthGateway.jsx)
// ==========================================
import { useState, useEffect } from 'react';
import { retrieveLaunchParams } from '@tma.js/sdk-react';
import { callEdgeFunction } from '../services/api';
import RegisterForm from './RegisterForm';

export default function AuthGateway() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const authenticate = async () => {
      try {
        let initDataRaw = "";
        try {
          const params = retrieveLaunchParams();
          initDataRaw = params.initDataRaw || "";
        } catch (e) {
          console.log("Modo desarrollo: No se detectó Telegram.");
        }
        
        // Llamamos a la Edge Function con el initData real o con el ID de prueba (dev)
        const response = await callEdgeFunction('auth-webapp', {
          initData: initDataRaw || null,
          telegram_id_dev: 123456789 // Nuestro ID de prueba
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

  // Si el usuario es nuevo
  return (
    <RegisterForm 
      telegramData={userData?.telegram_data} 
      onRegistered={() => window.location.reload()} 
    />
  );
}