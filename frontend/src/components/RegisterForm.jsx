// ==========================================
// COMPONENTE: FORMULARIO DE REGISTRO (src/components/RegisterForm.jsx)
// ==========================================
import { useState } from 'react';
import { callEdgeFunction } from '../services/api';

export default function RegisterForm({ telegramData, onRegistered }) {
  const [tipoUsuario, setTipoUsuario] = useState('cliente');
  const [formData, setFormData] = useState({
    nombre: `${telegramData?.first_name || ''} ${telegramData?.last_name || ''}`.trim(),
    documento: '',
    telefono: '',
    llave_bre_b: '',
    vehiculo_placa: '',
    vehiculo_marca: '',
    vehiculo_color: '',
    vehiculo_tipo_id: '', // 'Moto' o 'Carro'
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
      let urls = {
        url_soat: null,
        url_licencia_conduccion: null,
        url_licencia_transito: null,
        url_tecnomecanica: null
      };

      // 1. Si es Asesor, subir imágenes primero a Storage
      if (tipoUsuario === 'asesor') {
        for (const [key, file] of Object.entries(files)) {
          if (file) {
            const formDataUpload = new FormData();
            formDataUpload.append('file', file);
            formDataUpload.append('tipo_documento', key);
            // En dev mode, enviamos el telegram_id como fallback
            formDataUpload.append('telegram_id_dev', telegramData.telegram_id);

            const uploadRes = await callEdgeFunction('upload-document', formDataUpload);
            // Nota: Supabase functions.invoke no siempre maneja bien FormData,
            // si falla, usaremos un fetch directo para esta parte.
            urls[`url_${key}`] = uploadRes.path; 
          }
        }
      }

      // 2. Llamar a register-user
      const payload = {
        ...formData,
        tipo_usuario: tipoUsuario,
        telegram_id_dev: telegramData.telegram_id, // Fallback dev
                vehiculo_tipo_id: formData.vehiculo_tipo_id === 'Moto' 
            ? '4753cb65-711c-4d52-afdb-39cbd72c481e' 
            : '4a117cba-d108-426f-b23d-ec106dde98f4',
        ...urls
      };

      const response = await callEdgeFunction('register-user', payload);
      
      if (response.success) {
        onRegistered(); // Avisa al padre que ya se registró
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
        <button 
          onClick={() => setTipoUsuario('cliente')}
          style={{ flex: 1, padding: 10, backgroundColor: tipoUsuario === 'cliente' ? '#0A2A4A' : '#ccc', color: 'white', border: 'none', borderRadius: 5 }}
        >
          Soy Cliente
        </button>
        <button 
          onClick={() => setTipoUsuario('asesor')}
          style={{ flex: 1, padding: 10, backgroundColor: tipoUsuario === 'asesor' ? '#0A2A4A' : '#ccc', color: 'white', border: 'none', borderRadius: 5 }}
        >
          Soy Asesor
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <input type="text" name="nombre" placeholder="Nombre Completo" value={formData.nombre} onChange={handleInputChange} required />
        <input type="text" name="documento" placeholder="Cédula de Ciudadanía" value={formData.documento} onChange={handleInputChange} required />
        <input type="text" name="telefono" placeholder="Teléfono Celular" value={formData.telefono} onChange={handleInputChange} required />
        <input type="text" name="llave_bre_b" placeholder="Llave Bre-B (Para pagos)" value={formData.llave_bre_b} onChange={handleInputChange} required />

        {tipoUsuario === 'asesor' && (
          <>
            <hr />
            <h3>Datos del Vehículo</h3>
            <select name="vehiculo_tipo_id" value={formData.vehiculo_tipo_id} onChange={handleInputChange} required>
              <option value="">Selecciona tipo de vehículo...</option>
              <option value="Moto">Mototaxi</option>
              <option value="Carro">Taxi</option>
            </select>
            <input type="text" name="vehiculo_placa" placeholder="Placa del Vehículo" value={formData.vehiculo_placa} onChange={handleInputChange} required />
            <input type="text" name="vehiculo_marca" placeholder="Marca (Ej. Bajaj)" value={formData.vehiculo_marca} onChange={handleInputChange} />
            <input type="text" name="vehiculo_color" placeholder="Color" value={formData.vehiculo_color} onChange={handleInputChange} />

            <hr />
            <h3>Documentos</h3>
            <label>SOAT: <input type="file" name="soat" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
            <label>Licencia de Conducción: <input type="file" name="licencia_conduccion" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
            <label>Licencia de Tránsito: <input type="file" name="licencia_transito" accept="image/*,application/pdf" onChange={handleFileChange} /></label>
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