JET Service Dashboard

GitHub Pages serves the English overview from dist. summary.json contains
aggregates only. Private tickets are encrypted locally before publication
with AES-256-GCM, a random 256-bit key and a fresh 96-bit nonce. tickets.enc
contains the nonce followed by the ciphertext and 128-bit authentication tag.

Use "Unlock private tickets" and select the key file on your device.
The browser decrypts the snapshot in memory. Anyone holding the key can
open all tickets in this snapshot. Keep the key and plaintext outside Git.
