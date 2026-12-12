# Configurar Supabase para el modo pareja

Lo hace el dueño de la cuenta. Claude nunca ve contraseñas ni la clave secreta.

1. **Cuenta y proyecto**
   - Entrar a https://supabase.com y crear una cuenta.
   - Crear un proyecto llamado `que-cocino`, región **South America (São Paulo)**.
   - La contraseña de la base de datos guárdenla ustedes; la app no la usa.
2. **Crear las tablas**
   - Menú **SQL Editor → New query**.
   - Pegar todo el contenido de `esquema.sql` y presionar **Run**. Debe decir "Success".
3. **Inicio de sesión sin correos**
   - **Authentication → Sign In / Providers → Email**: dejar Email activado y **desactivar "Confirm email"**. Guardar.
   - Motivo: el correo gratis de Supabase solo envía a los miembros del equipo del proyecto y 2 mensajes por hora.
4. **Pasar a Claude dos datos** (son públicos por diseño):
   - **Project URL** (Project Settings → Data API), del tipo `https://xxxx.supabase.co`.
   - **Publishable key** (Project Settings → API Keys), empieza con `sb_publishable_`.
   - **Nunca** compartan la *secret key* (`sb_secret_...`).
5. **Cuando los dos ya tengan cuenta en la app**
   - **Authentication → Sign In / Providers**: desactivar **"Allow new users to sign up"**, para que nadie más pueda crear cuentas.

## A tener en cuenta
- Plan gratis: 500 MB de base de datos y 1 GB de fotos.
- Supabase **pausa los proyectos gratis tras 1 semana sin uso**. La app sigue funcionando en cada teléfono; para volver a sincronizar hay que reactivar el proyecto desde el panel.
