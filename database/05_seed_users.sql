INSERT INTO users (name,email,phone,role,password_hash) VALUES
('Admin User','admin@esic.in','9000000001','admin','$2a$10$aVdL9W9KULWQ1.0OhH9n3OT5C0zdJgWy1w4RaOQO1WKz/EFd6GlbW'),
('Raju Kumar','driver@esic.in','9876543210','driver','$2a$10$ApUlMeemJ.5QZ0YEe1.EPeSaMQPFjZEHsJSkHl8/e1PevfnmIdFxa'),
('Dr. Priya Sharma','staff@esic.in','9000000003','staff','$2a$10$efbfvqds0cmU4Frg41Wc7ue4.DFVyTn.DIPunGTxjy26R5N0lf1lO'),
('Ramesh Kumar','patient@esic.in','9000000004','patient','$2a$10$dEvxOIoiIllG6wsMbOwZEuzE39z7Vd6pl.Vi4/l/PjTA6rlCGcSha')
ON CONFLICT (email) DO NOTHING;