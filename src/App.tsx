import AppRoutes from './app/AppRoutes';
import AuthGate from './features/auth/AuthGate';

function App() {
  return (
    <AuthGate>
      <AppRoutes />
    </AuthGate>
  );
}

export default App;
