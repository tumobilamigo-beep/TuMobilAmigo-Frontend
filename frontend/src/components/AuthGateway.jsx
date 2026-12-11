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
  const [showRegisterForm, setShowRegisterForm] = useState(false);

  useEffect(() => {
    const authenticate = async () => {
      try {
        // ESTRATEGIA DOBLE: Intentar con el objeto global de Telegram (el más confiable)
        let initDataRaw = window.Telegram?.WebApp?.initData;

        // Si no existe, intentar con la librería
        if (!initDataRaw) {
          try {
            const params = retrieveLaunchParams();
            initDataRaw = params.initDataRaw || "";
          } catch (e) {
            console.log("Fallo la librería SDK.");
          }
        }

        // Si después de ambos intentos sigue vacío, lanzamos el error
        if (!initDataRaw) {
          throw new Error("No se detectó Telegram. Asegúrate de abrir la app desde el botón del bot.");
        }

        const response = await callEdgeFunction('auth-webapp', { initData: initDataRaw });
        
        if (response.success) {
          if (response.error === "Usuario suspendido") {
            setError("Tu cuenta está suspendida. Contacta al administrador.");
          } else {
            setUserData(response);
          }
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

  if (loading) return <div style={{ padding: 20, textAlign: 'center', fontFamily: 'sans-serif' }}>Cargando Tu Mobil Amigo... 🚗</div>;
  if (error) return <div style={{ padding: 20, textAlign: 'center', color: 'red', fontFamily: 'sans-serif' }}>Error: {error}</div>;

  if (showRegisterForm) {
    return (
      <RegisterForm 
        telegramData={userData?.telegram_data} 
        onRegistered={() => window.location.reload()}
      />
    );
  }

  if (userData?.is_registered) {
    return (
      <div style={{ padding: 20, textAlign: 'center', fontFamily: 'sans-serif' }}>
        <h2>¡Hola de nuevo, {userData.user.nombre}!</h2>
        <p>Rol: {userData.user.tipo_usuario}</p>
        <p style={{ color: '#00A8E8', fontWeight: 'bold' }}>(Aquí irá el mapa y la app en el siguiente paso)</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh' }}>
      <h1 style={{ color: '#0A2A4A' }}>¡Bienvenido a Tu Mobil Amigo!</h1>
      <p style={{ fontSize: '16px', color: '#555', marginBottom: '30px' }}>
        Hola {userData?.telegram_data?.first_name}, aún no tienes una cuenta activa en nuestra plataforma.
      </p>
      <button 
        onClick={() => setShowRegisterForm(true)}
        style={{ 
          padding: '15px 20px', 
          backgroundColor: '#00A8E8', 
          color: 'white', 
          border: 'none', 
          borderRadius: '8px', 
          fontSize: '18px', 
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        Crear mi cuenta ahora
      </button>
    </div>
  );
}