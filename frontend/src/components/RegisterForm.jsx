// ==========================================
// COMPONENTE: FORMULARIO DE REGISTRO (RegisterForm.jsx)
// ==========================================
import { useState } from 'react';
import { callEdgeFunction, setAuthJwt } from '../services/api';

export default function RegisterForm({
  telegramData, initData, referidoData, padrinoSuspendido, onRegistered,
}) {
  const [tipoUsuario, setTipoUsuario] = useState('cliente');
  const [formData, setFormData] = useState({
    nombre: `${telegramData?.first_name || ''} ${telegramData?.last_name || ''}`.trim(),
    documento: '',
    telefono: '',
    llave_bre_b: '',
    vehiculo_placa: '',
    vehiculo_marca: '',
    vehiculo_color: '',
    vehiculo_tipo_nombre: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        initData,
        tipo_usuario: tipoUsuario,
        nombre: formData.nombre.trim(),
        documento: formData.documento.trim(),
        telefono: formData.telefono.trim(),
        llave_bre_b: formData.llave_bre_b.trim(),
        codigo_referido_padrino: referidoData?.codigo || null,
      };

      if (tipoUsuario === 'asesor') {
        if (!formData.vehiculo_tipo_nombre || !formData.vehiculo_placa) {
          throw new Error('Completa tipo de vehículo y placa');
        }
        payload.vehiculo_tipo_nombre = formData.vehiculo_tipo_nombre;
        payload.vehiculo_placa = formData.vehiculo_placa.toUpperCase();
        payload.vehiculo_marca = formData.vehiculo_marca;
        payload.vehiculo_color = formData.vehiculo_color;
      }

      const response = await callEdgeFunction('register-user', payload);

      if (response.success) {
        if (response.jwt) setAuthJwt(response.jwt);
        onRegistered(); // revalidación en React, sin reload
      } else {
        throw new Error(response.error || 'Error al registrar');
      }
    } catch (err) {
      setError(err.message || 'Error al registrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 500, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#0A2A4A' }}>Crear Cuenta</h2>

      {referidoData && (
        <div style={{ backgroundColor: '#e8f5e9', padding: 15, borderRadius: 8, marginBottom: 20, border: '1px solid #4caf50' }}>
          <p style={{ margin: 0, color: '#2e7d32', fontWeight: 'bold' }}>
            🎁 Vienes referido por: {referidoData.nombre}
          </p>
          <p style={{ margin: '5px 0 0 0', fontSize: 14, color: '#555' }}>
            Al aprobar tus documentos, él será tu patrocinador Nivel 1.
          </p>
        </div>
      )}

      {padrinoSuspendido && (
        <div style={{ backgroundColor: '#ffebee', padding: 15, borderRadius: 8, marginBottom: 20, border: '1px solid #f44336' }}>
          <p style={{ margin: 0, color: '#c62828', fontWeight: 'bold' }}>
            ⚠️ Tu patrocinador se encuentra suspendido.
          </p>
          <p style={{ margin: '5px 0 0 0', fontSize: 14, color: '#555' }}>
            Te registrarás sin un padrino asignado.
          </p>
        </div>
      )}

      {error && (
        <div style={{ backgroundColor: '#ffebee', color: '#c62828', padding: 10, borderRadius: 5, marginBottom: 15 }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: 20, display: 'flex', gap: 10 }}>
        <button type="button" onClick={() => setTipoUsuario('cliente')}
          style={{ flex: 1, padding: 12, backgroundColor: tipoUsuario === 'cliente' ? '#0A2A4A' : '#e0e0e0', color: tipoUsuario === 'cliente' ? 'white' : '#333', border: 'none', borderRadius: 8, fontWeight: 'bold' }}>
          Soy Cliente
        </button>
        <button type="button" onClick={() => setTipoUsuario('asesor')}
          style={{ flex: 1, padding: 12, backgroundColor: tipoUsuario === 'asesor' ? '#0A2A4A' : '#e0e0e0', color: tipoUsuario === 'asesor' ? 'white' : '#333', border: 'none', borderRadius: 8, fontWeight: 'bold' }}>
          Soy Asesor
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <input type="text" name="nombre" placeholder="Nombre Completo" value={formData.nombre} onChange={handleInputChange} required style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
        <input type="text" name="documento" placeholder="Cédula" value={formData.documento} onChange={handleInputChange} required inputMode="numeric" style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
        <input type="tel" name="telefono" placeholder="Teléfono (3XXXXXXXXX)" value={formData.telefono} onChange={handleInputChange} required inputMode="numeric" maxLength={10} style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
        <input type="text" name="llave_bre_b" placeholder="Llave Bre-B" value={formData.llave_bre_b} onChange={handleInputChange} required style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />

        {tipoUsuario === 'asesor' && (
          <>
            <h3 style={{ margin: '10px 0', color: '#0A2A4A' }}>Datos del Vehículo</h3>
            <select name="vehiculo_tipo_nombre" value={formData.vehiculo_tipo_nombre} onChange={handleInputChange} required style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }}>
              <option value="">Selecciona tipo de vehículo...</option>
              <option value="Moto">Mototaxi</option>
              <option value="Carro">Taxi</option>
            </select>
            <input type="text" name="vehiculo_placa" placeholder="Placa" value={formData.vehiculo_placa} onChange={handleInputChange} required maxLength={6} style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
            <input type="text" name="vehiculo_marca" placeholder="Marca (Ej. Bajaj)" value={formData.vehiculo_marca} onChange={handleInputChange} style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
            <input type="text" name="vehiculo_color" placeholder="Color" value={formData.vehiculo_color} onChange={handleInputChange} style={{ padding: 12, borderRadius: 5, border: '1px solid #ccc' }} />
          </>
        )}

        <button type="submit" disabled={loading}
          style={{ marginTop: 20, padding: 15, backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: 8, fontSize: 18, fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? 'Registrando...' : 'Finalizar Registro'}
        </button>
      </form>
    </div>
  );
}