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
          throw new Error("No se detectó Telegram. Abre la app desde el botón del bot.");
        }

        setInitDataStr(initDataRaw);

        // Recuperamos el ID de sesión previo (para detectar cambio de cuenta)
        const savedSessionId = localStorage.getItem('session_telegram_id');

        // Llamamos a la Edge Function con el initData y el session_id (si existe)
        const response = await callEdgeFunction('auth-webapp', { 
          initData: initDataRaw,
          session_telegram_id: savedSessionId ? parseInt(savedSessionId) : null
        });
        
        if (response.success) {
          // GUARDAMOS LA NUEVA SESIÓN (Para futuras validaciones)
          if (response.user?.id) {
             // Nota: Usamos el telegram_id que nos devuelve el backend para guardarlo
             const tgUser = JSON.parse(new URLSearchParams(initDataRaw).get("user") || "{}");
             localStorage.setItem('session_telegram_id', tgUser.id);
          }
          setUserData(response);
        } else {
          // MANEJO DE CAMBIO DE CUENTA (SESSION_MISMATCH)
          if (response.error === "SESSION_MISMATCH") {
            console.log("Cambio de cuenta detectado. Reiniciando app...");
            localStorage.removeItem('session_telegram_id');
            window.location.reload();
            return;
          }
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
  if (error) return <div style={{ padding: 20, textAlign: 'center', color: 'red', fontFamily: 'sans-serif', fontWeight: 'bold' }}>Error: {error}</div>;

  // FLUJO 1: Mostrar el formulario de registro
  if (showRegisterForm) {
    return (
      <RegisterForm 
        telegramData={userData?.telegram_data} 
        initData={initDataStr}
        referidoData={userData?.referido}         // <-- NUEVO: Datos del padrino
        padrinoSuspendido={userData?.padrino_suspendido} // <-- NUEVO: Aviso de padrino suspendido
        onRegistered={() => window.location.reload()} 
      />
    );
  }

  // FLUJO 2: Usuario YA REGISTRADO (Semáforo de Estados)
  if (userData?.is_registered) {
    const { estado, nombre, tipo_usuario } = userData.user;

    // 2.1 Estado Suspendido (Rojo)
    if (estado === 'suspendido') {
      return (
        <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', backgroundColor: '#ffebee', minHeight: '100vh' }}>
          <h2 style={{ color: '#c62828' }}>Cuenta Suspendida 🚫</h2>
          <p>Hola {nombre}, tu cuenta ha sido suspendida por el equipo de seguridad.</p>
          <p>Por favor, contacta a soporte para más información.</p>
        </div>
      );
    }

    // 2.2 Estado Inactivo (Amarillo)
    if (estado === 'inactivo') {
      return (
        <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', backgroundColor: '#fff8e1', minHeight: '100vh' }}>
          <h2 style={{ color: '#f57f17' }}>Cuenta Inactiva ⚠️</h2>
          <p>Hola {nombre}, hemos notado que no has usado la app en un tiempo.</p>
          <p>Para reactivar tus beneficios, recuerda completar tu cuota de servicios.</p>
          {/* Aquí podrías añadir un botón para que el usuario entre igual a la app */}
        </div>
      );
    }

    // 2.3 Estado Activo (Verde - Bienvenida)
    return (
      <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', backgroundColor: '#e8f5e9', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h1 style={{ color: '#2e7d32' }}>¡Hola de nuevo, {nombre}! 👋</h1>
        <p style={{ fontSize: '16px' }}>Rol: <strong>{tipo_usuario.toUpperCase()}</strong></p>
        <p style={{ color: '#00A8E8', fontWeight: 'bold', marginTop: '20px' }}>
          (El botón para ingresar al mapa estará aquí en el siguiente paso)
        </p>
      </div>
    );
  }

  // FLUJO 3: Usuario NUEVO (Pantalla de Bienvenida)
  return (
    <div style={{ padding: 30, textAlign: 'center', fontFamily: 'sans-serif', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh' }}>
      <h1 style={{ color: '#0A2A4A' }}>¡Bienvenido a Tu Mobil Amigo!</h1>
      <p style={{ fontSize: '16px', color: '#555', marginBottom: '30px' }}>
        Hola {userData?.telegram_data?.first_name}, aún no tienes una cuenta activa.
      </p>
      <button 
        onClick={() => setShowRegisterForm(true)}
        style={{ padding: '15px', backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}
      >
        Crear mi cuenta ahora
      </button>
    </div>
  );
}