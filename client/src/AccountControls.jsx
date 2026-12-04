import React, { useState } from 'react';
import { UserRound, LogOut } from 'lucide-react';
import { useSession } from './sessionContext.jsx';
import { authenticationMessage } from '../../shared/accountAccess.mjs';
export default function AccountControls() {
  const session = useSession();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!session) return null;
  const linked = session.user.providerData?.some((item) => item.providerId === 'google.com');
  async function run(operation) {
    setBusy(true); setError('');
    try { await operation(); } catch (error) { setError(authenticationMessage(error)); }
    finally { setBusy(false); }
  }
  return <details className="account-menu"><summary className="secondary-button" aria-label="Cont Raul"><UserRound size={17} /><span>Raul</span></summary>
    <div className="account-popover"><strong>Cont Raul</strong><small>{session.user.email}</small>
      {linked ? <span className="account-linked">Google conectat</span> : <button className="secondary-button" disabled={busy} onClick={() => run(session.linkGoogle)}>Conecteaza Google</button>}
      <button className="secondary-button" disabled={busy} onClick={() => run(session.logout)}><LogOut size={16} />Deconectare</button>
      {error && <p className="quiz-error" role="alert">{error}</p>}
    </div>
  </details>;
}
