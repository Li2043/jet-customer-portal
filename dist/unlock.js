'use strict';
const picker = document.getElementById('key-file');
const statusText = document.getElementById('unlock-status');
picker.addEventListener('change', async () => {
  const file = picker.files[0];
  if (!file) return;
  picker.disabled = true;
  try {
    if (file.size > 100) throw new Error();
    const hex = (await file.text()).trim();
    if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error();
    const bytes = Uint8Array.from(hex.match(/../g), part => parseInt(part, 16));
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
    bytes.fill(0);
    statusText.textContent = 'Opening private tickets…';
    const response = await fetch('tickets.enc', {cache:'no-store'});
    if (!response.ok) throw new Error();
    const packet = new Uint8Array(await response.arrayBuffer());
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:packet.subarray(0,12), tagLength:128}, key, packet.subarray(12));
    const data = JSON.parse(new TextDecoder().decode(plain));
    new Uint8Array(plain).fill(0);
    window.DEMO_TICKETS = data.tickets;
    window.DEMO_CLIENTS = data.clients;
    window.DATA_META = data.meta;
    picker.value = '';
    document.getElementById('gate').remove();
    const shell = document.getElementById('private-shell');
    document.body.append(shell.content);
    shell.remove();
    document.getElementById('lock').onclick = () => location.replace('./');
    const script = document.createElement('script');
    script.src = 'portal.js';
    if (!location.hash) history.replaceState(null,'','#tickets');
    document.body.append(script);
  } catch {
    picker.value = '';
    picker.disabled = false;
    statusText.textContent = 'Could not unlock the tickets. Check the selected key file and try again.';
  }
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
