JET Service Dashboard

GitHub Pages serves the English overview from dist. summary.json contains
aggregates only. Private tickets are encrypted locally before publication
with AES-256-GCM, a random 256-bit key and a fresh 96-bit nonce. tickets.enc
contains the nonce followed by the ciphertext and 128-bit authentication tag.

Use "Unlock private tickets" and enter the dashboard password. PBKDF2-SHA-256
(600,000 iterations and a random 16-byte salt) derives the AES-256-GCM key
that unwraps the ticket key in access-v1.enc. The browser decrypts the
snapshot in memory. The shared password grants access to all tickets.
