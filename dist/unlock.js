'use strict';
const form = document.getElementById('unlock-form');
const passwordInput = document.getElementById('dashboard-password');
const unlockButton = document.getElementById('unlock-button');
const statusText = document.getElementById('unlock-status');

async function fetchPacket(file) {
  const response = await fetch(file, {cache:'no-store'});
  if (!response.ok) throw new Error('Snapshot unavailable');
  return new Uint8Array(await response.arrayBuffer());
}

async function unlockKey(password, envelope) {
  if (envelope.length !== 76) throw new Error('Invalid key file');
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({
    name:'PBKDF2', salt:envelope.subarray(0,16), iterations:600000, hash:'SHA-256'
  }, material, {name:'AES-GCM',length:256}, false, ['unwrapKey']);
  return crypto.subtle.unwrapKey('raw', envelope.subarray(28), key,
    {name:'AES-GCM',iv:envelope.subarray(16,28)}, 'AES-GCM', false, ['decrypt']);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (unlockButton.disabled) return;
  const password = passwordInput.value;
  passwordInput.value = '';
  passwordInput.disabled = unlockButton.disabled = true;
  statusText.textContent = 'Unlocking dashboard…';
  try {
    const envelope = await fetchPacket('access-v1.enc');
    const key = await unlockKey(password,envelope);
    const packet = await fetchPacket('tickets.enc');
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:packet.subarray(0,12), tagLength:128}, key, packet.subarray(12));
    const data = JSON.parse(new TextDecoder().decode(plain));
    new Uint8Array(plain).fill(0);
    window.DEMO_TICKETS = data.tickets;
    window.DEMO_CLIENTS = data.clients;
    window.DATA_META = data.meta;
    document.getElementById('gate').remove();
    const shell = document.getElementById('private-shell');
    document.body.append(shell.content);
    shell.remove();
    document.getElementById('lock').onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); };
    const script = document.createElement('script');
    script.src = 'portal.js?v=ranked-workload';
    document.body.append(script);
  } catch (error) {
    passwordInput.disabled = unlockButton.disabled = false;
    passwordInput.focus();
    statusText.textContent = error.name === 'OperationError' ? 'Could not unlock the dashboard. Check your password and try again.' : 'Could not load the dashboard. Refresh and try again.';
  }
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
