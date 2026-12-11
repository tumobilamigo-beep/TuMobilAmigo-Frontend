// ==========================================
// COMPONENTE: FORMULARIO DE REGISTRO (src/components/RegisterForm.jsx)
// ==========================================
import { useState } from 'react';
import { callEdgeFunction } from '../services/api';

export default function RegisterForm({ telegramData, initData, onRegistered }) { // <-- Recibimos initData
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

      // 1. Subir imágenes (si es asesor)
      if (tipoUsuario === 'asesor') {
        for (const [key, file] of Object.entries(files)) {
          if (file) {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('tipo_documento', key);
            formDataUpload.append('initData', initData); // <-- Usamos el initData real

            // Usamos fetch nativo porque supabase.functions.invoke falla con FormData
            const uploadRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-document`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
              },
              body: formDataUpload
            });
            
            const uploadData = await uploadRes.json();
            if (!uploadData.success) throw new Error(uploadData.error);
            
            urls[`url_${key}`] = uploadData.path; 
          }
        }
      }

      // 2. Llamar a register-user
      const payload = {
        ...formData,
        tipo_usuario: tipoUsuario,
        initData: initData, // <-- Enviamos el initData real
        vehiculo_tipo_id: formData.vehiculo_tipo_id === 'Moto' ? '4753cb65-711c-4d52-afdb-39cbd72c481e' : '4a117cba-d108-426f-b23d-ec106dde98f4',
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
    <div style={{ padding: 20 }}>
      <h2>Crear Cuenta</h2>
      {error && <div style={{ color: 'red', marginBottom: 10 }}>{error}</div>}

      <div style={{ marginBottom: 20, display: 'flex', gap: 10 }}>
        <button type="button" onClick={() => setTipoUsuario('cliente')} style={{ flex: 1, padding: 10, backgroundColor: tipoUsuario === 'cliente' ? '#0A2A4A' : '#ccc', color: 'white', border: 'none', borderRadius: 5 }}>Soy Cliente</button>
        <button type="button" onClick={() => setTipoUsuario('asesor')} style={{ flex: 1, padding: 10, backgroundColor: tipoUsuario === 'asesor' ? '#0A2A4A' : '#ccc', color: 'white', border: 'none', borderRadius: 5 }}>Soy Asesor</button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <input type="text" name="nombre" placeholder="Nombre Completo" value={formData.nombre} onChange={handleInputChange} required />
        <input type="text" name="documento" placeholder="Cédula" value={formData.documento} onChange={handleInputChange} required />
        <input type="text" name="telefono" placeholder="Teléfono" value={formData.telefono} onChange={handleInputChange} required />
        <input type="text" name="llave_bre_b" placeholder="Llave Bre-B" value={formData.llave_bre_b} onChange={handleInputChange} required />

        {tipoUsuario === 'asesor' && (
          <>
            <hr />
            <h3>Datos del Vehículo</h3>
            <select name="vehiculo_tipo_id" value={formData.vehiculo_tipo_id} onChange={handleInputChange} required>
              <option value="">Selecciona...</option>
              <option value="Moto">Mototaxi</option>
              <option value="Carro">Taxi</option>
            </select>
            <input type="text" name="vehiculo_placa" placeholder="Placa" value={formData.vehiculo_placa} onChange={handleInputChange} required />
            <input type="text" name="vehiculo_marca" placeholder="Marca" value={formData.vehiculo_marca} onChange={handleInputChange} />
            <input type="text" name="vehiculo_color" placeholder="Color" value={formData.vehiculo_color} onChange={handleInputChange} />

            <hr />
            <h3>Documentos</h3>
            <label>SOAT: <input type="file" name="soat" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
            <label>Licencia Conducción: <input type="file" name="licencia_conduccion" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
            <label>Licencia Tránsito: <input type="file" name="licencia_transito" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
            <label>Tecnomecánica: <input type="file" name="tecnomecanica" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
          </>
        )}

        <button type="submit" disabled={loading} style={{ marginTop: 20, padding: 15, backgroundColor: '#00A8E8', color: 'white', border: 'none', borderRadius: 5, fontSize: 16 }}>
          {loading ? 'Registrando...' : 'Finalizar Registro'}
        </button>
      </form>
    </div>
  );
}