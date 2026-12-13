import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('QuizFlash ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = this.state.message;
      if (this.state.message.includes('Quota exceeded')) {
        friendlyMsg =
          'Le quota quotidien de la base de données est temporairement atteint. Il sera réinitialisé demain (minuit heure du Pacifique).';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMsg =
          'Accès refusé par les règles de sécurité Firestore. Vérifie ta connexion au compte.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#090A1E] text-white">
          <div className="w-full max-w-md rounded-2xl bg-[#13153A] border-2 border-amber-400 p-6 space-y-4 text-center shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="text-lg font-extrabold">Oups — une erreur est survenue</h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {friendlyMsg}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm border-2 border-slate-950 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recharger QuizFlash</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
