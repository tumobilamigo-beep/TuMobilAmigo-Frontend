// ==========================================
// COMPONENTE: FORMULARIO DE REGISTRO (src/components/RegisterForm.jsx)
// ==========================================
import { useState } from 'react';
import { callEdgeFunction } from '../services/api';

export default function RegisterForm({ 
  telegramData, 
  initData, 
  referidoData, 
  padrinoSuspendido, 
  onRegistered 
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
    vehiculo_tipo_id: '',
  });
  
  const [files, setFiles] = useState({
    soat: null,
    licencia_conduccion: null,
    licencia_transito: null,
    tecnomecanica: null,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setFiles({ ...files, [e.target.name]: e.target.files[0] });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let urls = { url_soat: null, url_licencia_conduccion: null, url_licencia_transito: null, url_tecnomecanica: null };

      // 1. Si es Asesor, subir imágenes primero a Storage
      if (tipoUsuario === 'asesor') {
        // Validación rápida en frontend
        if (!formData.vehiculo_placa || !formData.vehiculo_tipo_id) {
          throw new Error("Por favor, completa los datos del vehículo (Placa y Tipo).");
        }

        for (const [key, file] of Object.entries(files)) {
          if (file) {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('tipo_documento', key);
            formDataUpload.append('initData', initData);

            // Usamos fetch nativo porque supabase.functions.invoke falla con FormData
            const uploadRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-document`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
              },
              body: formDataUpload
            });
            
            const uploadData = await uploadRes.json();
            if (!uploadData.success) throw new Error(uploadData.error || "Error al subir imagen");
            
            urls[`url_${key}`] = uploadData.path; 
          }
        }
      }

      // 2. Llamar a register-user
      const payload = {
        ...formData,
        tipo_usuario: tipoUsuario,
        initData: initData,
        // Asignamos los UUIDs reales de los tipos de vehículo
        vehiculo_tipo_id: formData.vehiculo_tipo_id === 'Moto' 
            ? '4753cb65-711c-4d52-afdb-39cbd72c481e' 
            : '4a117cba-d108-426f-b23d-ec106dde98f4',
        ...urls
      };

      const response = await callEdgeFunction('register-user', payload);
      
      if (response.success) {
        onRegistered(); 
      } else {
        throw new Error(response.error || "Error al registrar");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '500px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#0A2A4A' }}>Crear Cuenta</h2>
      
      {/* AVISO DE REFERIDOS */}
      {referidoData && (
        <div style={{ backgroundColor: '#e8f5e9', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #4caf50' }}>
          <p style={{ margin: 0, color: '#2e7d32', fontWeight: 'bold' }}>
            🎁 Vienes referido por: {referidoData.nombre}
          </p>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#555' }}>
            Al registrarte, él será tu patrocinador Nivel 1.
          </p>
        </div>
      )}

      {padrinoSuspendido && (
        <div style={{ backgroundColor: '#ffebee', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #f44336' }}>
          <p style={{ margin: 0, color: '#c62828', fontWeight: 'bold' }}>
            ⚠️ Tu patrocinador se encuentra suspendido.
          </p>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#555' }}>
            Te registrarás sin un padrino asignado por ahora.
          </p>
        </div>
      )}

      {error && <div style={{ backgroundColor: '#ffebee', color: '#c62828', padding: '10px', borderRadius: '5px', marginBottom: '15px' }}>{error}</div>}

      {/* SELECTOR DE ROL */}
      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <button 
          type="button" 
          onClick={() => setTipoUsuario('cliente')} 
          style={{ flex: 1, padding: '12px', backgroundColor: tipoUsuario === 'cliente' ? '#0A2A4A' : '#e0e0e0', color: tipoUsuario === 'cliente' ? 'white' : '#333', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}
        >
          Soy Cliente
        </button>
        <button 
          type="button" 
          onClick={() => setTipoUsuario('asesor')} 
          style={{ flex: 1, padding: '12px', backgroundColor: tipoUsuario === 'asesor' ? '#0A2A4A' : '#e0e0e0', color: tipoUsuario === 'asesor' ? 'white' : '#333', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}
        >
          Soy Asesor
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <input type="text" name="nombre" placeholder="Nombre Completo" value={formData.nombre} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
        <input type="text" name="documento" placeholder="Cédula de Ciudadanía" value={formData.documento} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
        <input type="text" name="telefono" placeholder="Teléfono Celular" value={formData.telefono} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
        <input type="text" name="llave_bre_b" placeholder="Llave Bre-B (Para pagos)" value={formData.llave_bre_b} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />

        {tipoUsuario === 'asesor' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
            <h3 style={{ margin: '10px 0', color: '#0A2A4A' }}>Datos del Vehículo</h3>
            <select name="vehiculo_tipo_id" value={formData.vehiculo_tipo_id} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }}>
              <option value="">Selecciona tipo de vehículo...</option>
              <option value="Moto">Mototaxi</option>
              <option value="Carro">Taxi</option>
            </select>
            <input type="text" name="vehiculo_placa" placeholder="Placa del Vehículo" value={formData.vehiculo_placa} onChange={handleInputChange} required style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
            <input type="text" name="vehiculo_marca" placeholder="Marca (Ej. Bajaj)" value={formData.vehiculo_marca} onChange={handleInputChange} style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />
            <input type="text" name="vehiculo_color" placeholder="Color" value={formData.vehiculo_color} onChange={handleInputChange} style={{ padding: '12px', borderRadius: '5px', border: '1px solid #ccc' }} />

            <h3 style={{ margin: '10px 0', color: '#0A2A4A' }}>Documentos</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', backgroundColor: '#f5f5f5', padding: '15px', borderRadius: '8px' }}>
              <label style={{ fontSize: '14px', fontWeight: 'bold' }}>SOAT: <input type="file" name="soat" accept="image/*,application/pdf" onChange={handleFileChange} style={{ marginTop: '5px' }} /></label>
              <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Licencia de Conducción: <input type="file" name="licencia_conduccion" accept="image/*,application/pdf" onChange={handleFileChange} style={{ marginTop: '5px' }} /></label>
              <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Licencia de Tránsito: <input type="file" name="licencia_transito" accept="image/*,application/pdf" onChange={handleFileChange} style={{ marginTop: '5px' }} /></label>
              <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Tecnomecánica: <input type="file" name="tecnomecanica" accept="image/*,application/pdf" onChange={handleFileChange} style={{ marginTop: '5px' }} /></label>
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} style={{ marginTop: '20px', padding: '15px', backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? 'Registrando...' : 'Finalizar Registro'}
        </button>
      </form>
    </div>
  );
}