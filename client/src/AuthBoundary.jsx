import React, { lazy, Suspense } from 'react';
import { DATA_PROVIDER } from './api.js';
const FirebaseLogin = lazy(() => import('./FirebaseLogin.jsx'));
export default function AuthBoundary({ children }) {
  if (DATA_PROVIDER !== 'firestore') return children;
  return <Suspense fallback={<div className="auth-loading" role="status">Se verifica sesiunea...</div>}><FirebaseLogin>{children}</FirebaseLogin></Suspense>;
}
