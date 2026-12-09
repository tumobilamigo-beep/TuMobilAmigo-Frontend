// ==========================================
// COMPONENTE PRINCIPAL (src/App.jsx)
// ==========================================
import AuthGateway from './components/AuthGateway';

export default function App() {
  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <AuthGateway />
    </div>
  );
}