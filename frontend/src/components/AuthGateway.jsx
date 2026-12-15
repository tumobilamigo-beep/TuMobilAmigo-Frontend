// ==========================================
// COMPONENTE: GATEWAY DE AUTENTICACIÓN (AuthGateway.jsx)
// ==========================================
import { useState, useEffect, useCallback } from 'react';
import { retrieveLaunchParams } from '@tma.js/sdk-react';
import { callEdgeFunction, setAuthJwt } from '../services/api';
import RegisterForm from './RegisterForm';

export default function AuthGateway() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [error, setError] = useState(null);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [initDataStr, setInitDataStr] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const revalidate = useCallback(() => {
    setLoading(true);
    setError(null);
    setShowRegisterForm(false);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const authenticate = async () => {
      try {
        let initDataRaw = window.Telegram?.WebApp?.initData;
        if (!initDataRaw) {
          try {
            const params = retrieveLaunchParams();
            initDataRaw = params.initDataRaw || '';
          } catch { /* ignore */ }
        }
        if (!initDataRaw) throw new Error('No se detectó Telegram. Abre la app desde el botón del bot.');
        setInitDataStr(initDataRaw);

        const savedSessionId = localStorage.getItem('session_telegram_id');

        const response = await callEdgeFunction('auth-webapp', {
          initData: initDataRaw,
          session_telegram_id: savedSessionId ? parseInt(savedSessionId, 10) : null,
        });

        if (response.success) {
          if (response.jwt) setAuthJwt(response.jwt);
          if (response.is_registered) {
            try {
              const tgUser = JSON.parse(new URLSearchParams(initDataRaw).get('user') || '{}');
              if (tgUser.id) localStorage.setItem('session_telegram_id', String(tgUser.id));
            } catch { /* ignore */ }
          }
          setUserData(response);
          setShowRegisterForm(false);
        } else if (response.error === 'SESSION_MISMATCH') {
          setAuthJwt(null);
          localStorage.removeItem('session_telegram_id');
          setReloadKey((k) => k + 1);
          return;
        } else {
          setError(response.error || 'Error de autenticación');
        }
      } catch (err) {
        setError(err.message || 'Error de autenticación');
      } finally {
        setLoading(false);
      }
    };
    authenticate();
  }, [reloadKey]);

  if (loading) return <div style={{ padding: 20, textAlign: 'center', fontFamily: 'sans-serif' }}>Cargando Tu Mobil Amigo... 🚗</div>;
  if (error) return <div style={{ padding: 20, textAlign: 'center', color: '#c62828', fontWeight: 'bold', fontFamily: 'sans-serif' }}>Error: {error}</div>;

  if (showRegisterForm) {
    return (
      <RegisterForm
        telegramData={userData?.telegram_data}
        initData={initDataStr}
        referidoData={userData?.referido}
        padrinoSuspendido={userData?.padrino_suspendido}
        onRegistered={revalidate}
      />
    );
  }

  if (userData?.is_registered) {
    const { estado, estado_verificacion, nombre, tipo_usuario } = userData.user;

    // Suspendido (rojo)
    if (estado === 'suspendido') {
      return (
        <div style={{ padding: 30, textAlign: 'center', backgroundColor: '#ffebee', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#c62828' }}>Cuenta Suspendida 🚫</h2>
          <p>Hola {nombre}, tu cuenta ha sido suspendida por el equipo de seguridad.</p>
          <p>Contacta a soporte.</p>
        </div>
      );
    }
    // Inactivo (amarillo)
    if (estado === 'inactivo') {
      return (
        <div style={{ padding: 30, textAlign: 'center', backgroundColor: '#fff8e1', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#f57f17' }}>Cuenta Inactiva ⚠️</h2>
          <p>Hola {nombre}, no has usado la app en un tiempo.</p>
          <p>Para reactivar tus beneficios, completa tu cuota de servicios.</p>
        </div>
      );
    }
    // Activo + verificación
    if (estado_verificacion === 'pendiente_documentos') {
      return (
        <div style={{ padding: 30, textAlign: 'center', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#0A2A4A' }}>¡Hola, {nombre}!</h2>
          <p>Tu cuenta está activa. Aún debes subir tus documentos para operar plenamente.</p>
          <p style={{ color: '#555' }}>(Menú "Mis Documentos" llegará en la siguiente fase.)</p>
        </div>
      );
    }
    if (estado_verificacion === 'pendiente_aprobacion') {
      return (
        <div style={{ padding: 30, textAlign: 'center', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2>¡Hola, {nombre}!</h2>
          <p style={{ color: '#f57f17', fontWeight: 'bold' }}>🟡 Documentos en revisión</p>
          <p>Nuestro equipo está verificando tu documentación.</p>
        </div>
      );
    }
    if (estado_verificacion === 'rechazado') {
      return (
        <div style={{ padding: 30, textAlign: 'center', minHeight: '100vh', fontFamily: 'sans-serif' }}>
          <h2>¡Hola, {nombre}!</h2>
          <p style={{ color: '#c62828', fontWeight: 'bold' }}>🔴 Documentos rechazados</p>
          <p>Revisa "Mis Documentos" para ver el motivo (próxima fase).</p>
        </div>
      );
    }
    // aprobado
    return (
      <div style={{ padding: 30, textAlign: 'center', backgroundColor: '#e8f5e9', minHeight: '100vh', fontFamily: 'sans-serif' }}>
        <h2 style={{ color: '#2e7d32' }}>¡Hola de nuevo, {nombre}! 🟢</h2>
        <p>Rol: <strong>{tipo_usuario.toUpperCase()}</strong></p>
        <p style={{ color: '#00A8E8', fontWeight: 'bold', marginTop: 20 }}>
          (Aquí irá el mapa y el home en la siguiente fase)
        </p>
      </div>
    );
  }

  // Usuario nuevo
  return (
    <div style={{ padding: 30, textAlign: 'center', minHeight: '80vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      <h1 style={{ color: '#0A2A4A' }}>¡Bienvenido a Tu Mobil Amigo!</h1>
      <p style={{ fontSize: 16, color: '#555', marginBottom: 30 }}>
        Hola {userData?.telegram_data?.first_name}, aún no tienes una cuenta activa.
      </p>
      <button
        onClick={() => setShowRegisterForm(true)}
        style={{ padding: '15px 20px', backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: 8, fontSize: 18, fontWeight: 'bold', cursor: 'pointer' }}
      >
        Crear mi cuenta ahora
      </button>
    </div>
  );
}