JET Service Dashboard

Open the Pages homepage and enter the dashboard password. The browser decrypts
the snapshot in memory and opens Overview. Tickets and the overview charts use
the same records. Reload or select Lock to require the password again.

The deployed site contains no plaintext snapshot or aggregate data file.
tickets.enc contains the AES-256-GCM encrypted records. access-v1.enc wraps the
ticket key using a password-derived key (PBKDF2-SHA-256, 600,000 iterations).
The shared password grants access to the complete snapshot.
