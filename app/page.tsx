import GameScreen from '@/components/GameScreen';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import { FirebaseErrorBoundary } from '@/components/FirebaseErrorBoundary';

export default function Home() {
  return (
    <main className="app-shell">
      <FirebaseErrorBoundary>
        <FirebaseProvider>
          <GameScreen />
        </FirebaseProvider>
      </FirebaseErrorBoundary>
    </main>
  );
}
