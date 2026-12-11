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
  
  // NUEVO ESTADO: Guardamos el initData real de Telegram
  const [initDataStr, setInitDataStr] = useState("");

  useEffect(() => {
    const authenticate = async () => {
      try {
        let initDataRaw = window.Telegram?.WebApp?.initData;
        if (!initDataRaw) {
          try {
            const params = retrieveLaunchParams();
            initDataRaw = params.initDataRaw || "";
          } catch (e) {}
        }

        if (!initDataRaw) {
          throw new Error("No se detectó Telegram.");
        }

        // Guardamos el initData para usarlo en el registro
        setInitDataStr(initDataRaw);

        const response = await callEdgeFunction('auth-webapp', { initData: initDataRaw });
        
        if (response.success) {
          if (response.error === "Usuario suspendido") {
            setError("Tu cuenta está suspendida.");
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

  if (loading) return <div style={{ padding: 20, textAlign: 'center' }}>Cargando...</div>;
  if (error) return <div style={{ padding: 20, textAlign: 'center', color: 'red' }}>Error: {error}</div>;

  // FLUJO 1: Formulario de registro (Le pasamos el initData real)
  if (showRegisterForm) {
    return (
      <RegisterForm 
        telegramData={userData?.telegram_data} 
        initData={initDataStr} // <--- AQUÍ PASAMOS EL INITDATA
        onRegistered={() => window.location.reload()} 
      />
    );
  }

  // FLUJO 2: Usuario ya registrado
  if (userData?.is_registered) {
    return (
      <div style={{ padding: 20, textAlign: 'center' }}>
        <h2>¡Hola de nuevo, {userData.user.nombre}!</h2>
        <p>Rol: {userData.user.tipo_usuario}</p>
        <p style={{ color: '#00A8E8', fontWeight: 'bold' }}>(Aquí irá el mapa)</p>
      </div>
    );
  }

  // FLUJO 3: Bienvenida (Usuario nuevo)
  return (
    <div style={{ padding: 30, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh' }}>
      <h1 style={{ color: '#0A2A4A' }}>¡Bienvenido a Tu Mobil Amigo!</h1>
      <p style={{ fontSize: '16px', color: '#555', marginBottom: '30px' }}>
        Hola {userData?.telegram_data?.first_name}, aún no tienes una cuenta.
      </p>
      <button 
        onClick={() => setShowRegisterForm(true)}
        style={{ padding: '15px', backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', fontWeight: 'bold' }}
      >
        Crear mi cuenta ahora
      </button>
    </div>
  );
}