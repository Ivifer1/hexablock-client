export const AUTH_TEXT_CATALOG: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'common.error_empty': {
    es: 'Completa este campo',
    en: 'Fill in this field',
  },
  'common.error_network': {
    es: 'No se pudo conectar. Inténtalo de nuevo.',
    en: "Couldn't connect. Please try again.",
  },
  'common.error_server': {
    es: 'Algo salió mal en el servidor. Inténtalo de nuevo.',
    en: 'Something went wrong on the server. Please try again.',
  },
  'auth.header_title': {
    es: 'Cuenta',
    en: 'Account',
  },
  'login.title': {
    es: 'Iniciar sesión',
    en: 'Sign in',
  },
  'login.subtitle': {
    es: 'Accede para sincronizar tu progreso',
    en: 'Sign in to sync your progress',
  },
  'login.identifier': {
    es: 'Usuario',
    en: 'Username',
  },
  'login.identifier_placeholder': {
    es: 'jugador_01',
    en: 'player_01',
  },
  'login.password': {
    es: 'Contraseña',
    en: 'Password',
  },
  'login.password_placeholder': {
    es: '••••••••',
    en: '••••••••',
  },
  'login.password_show': {
    es: 'Mostrar contraseña',
    en: 'Show password',
  },
  'login.password_hide': {
    es: 'Ocultar contraseña',
    en: 'Hide password',
  },
  'login.submit': {
    es: 'Iniciar sesión',
    en: 'Sign in',
  },
  'login.submitting': {
    es: 'Entrando…',
    en: 'Signing in…',
  },
  'login.register_link': {
    es: 'Crear cuenta',
    en: 'Create account',
  },
  'login.guest': {
    es: 'Jugar sin cuenta',
    en: 'Play without an account',
  },
  'auth.or': {
    es: 'o',
    en: 'or',
  },
  'login.error_credentials': {
    es: 'Usuario o contraseña incorrectos',
    en: 'Incorrect username or password',
  },
  'login.error_network': {
    es: 'No se pudo conectar. Puedes jugar sin cuenta y volver a intentarlo más tarde.',
    en: "Couldn't connect. You can play without an account and try again later.",
  },
  'register.title': {
    es: 'Crear cuenta',
    en: 'Create account',
  },
  'register.subtitle': {
    es: 'Guarda tu progreso y compite en los rankings',
    en: 'Save your progress and compete on leaderboards',
  },
  'register.identifier': {
    es: 'Usuario',
    en: 'Username',
  },
  'register.identifier_placeholder': {
    es: 'jugador_01',
    en: 'player_01',
  },
  'register.identifier_hint': {
    es: '3–20 caracteres · minúsculas, números o _',
    en: '3–20 chars · lowercase, numbers, or _',
  },
  'register.identifier_checking': {
    es: 'Comprobando disponibilidad…',
    en: 'Checking availability…',
  },
  'register.identifier_available': {
    es: 'Usuario disponible',
    en: 'Username available',
  },
  'register.identifier_valid': {
    es: 'Formato de usuario válido',
    en: 'Valid username format',
  },
  'register.password': {
    es: 'Contraseña',
    en: 'Password',
  },
  'register.password_placeholder': {
    es: '••••••••',
    en: '••••••••',
  },
  'register.password_hint': {
    es: 'Mínimo 8 caracteres',
    en: 'At least 8 characters',
  },
  'register.password_valid': {
    es: 'Contraseña válida',
    en: 'Valid password',
  },
  'register.confirm': {
    es: 'Confirmar contraseña',
    en: 'Confirm password',
  },
  'register.confirm_placeholder': {
    es: '••••••••',
    en: '••••••••',
  },
  'register.confirm_match': {
    es: 'Las contraseñas coinciden',
    en: 'Passwords match',
  },
  'register.submit': {
    es: 'Crear cuenta',
    en: 'Create account',
  },
  'register.submitting': {
    es: 'Creando cuenta…',
    en: 'Creating account…',
  },
  'register.login_link': {
    es: 'Ya tengo una cuenta',
    en: 'I already have an account',
  },
  'register.error_invalid_username': {
    es: 'Usa 3–20 caracteres: minúsculas, números o _',
    en: 'Use 3–20 chars: lowercase letters, numbers, or _',
  },
  'register.error_username_taken': {
    es: 'Este usuario ya está en uso',
    en: 'This username is already taken',
  },
  'register.error_mismatch': {
    es: 'Las contraseñas no coinciden',
    en: "Passwords don't match",
  },
  'register.error_short': {
    es: 'La contraseña es demasiado corta',
    en: 'The password is too short',
  },
  'register.error_exists': {
    es: 'No se pudo crear la cuenta: ese usuario ya existe. Prueba con otro.',
    en: "Couldn't create account: that username is already taken. Try another one.",
  },
  'register.error_invalid_input': {
    es: 'No se pudo crear la cuenta: revisa que el usuario y la contraseña cumplan el formato.',
    en: "Couldn't create account: check that your username and password match the required format.",
  },
  'register.error_network': {
    es: 'No se pudo crear la cuenta: sin conexión con el servidor. Inténtalo de nuevo.',
    en: "Couldn't create account: couldn't reach the server. Please try again.",
  },
  'register.error_server': {
    es: 'No se pudo crear la cuenta por un error del servidor. Inténtalo de nuevo.',
    en: "Couldn't create account due to a server error. Please try again.",
  },
  'register.error_cannot_create_username': {
    es: 'No se pudo crear la cuenta: el usuario debe tener 3–20 caracteres (a-z, 0-9 o _).',
    en: "Couldn't create account: username must be 3–20 characters (a-z, 0-9, or _).",
  },
  'register.error_cannot_create_password': {
    es: 'No se pudo crear la cuenta: la contraseña debe tener al menos 8 caracteres.',
    en: "Couldn't create account: password must be at least 8 characters.",
  },
  'register.error_cannot_create_mismatch': {
    es: 'No se pudo crear la cuenta: las contraseñas no coinciden.',
    en: "Couldn't create account: passwords don't match.",
  },
  'register.error_cannot_create_fields': {
    es: 'No se pudo crear la cuenta: revisa los campos marcados.',
    en: "Couldn't create account: please check the highlighted fields.",
  },
  'register.success': {
    es: 'Cuenta creada',
    en: 'Account created',
  },
  'auth.mock_on': {
    es: 'Mock: ON',
    en: 'Mock: ON',
  },
  'auth.mock_off': {
    es: 'Mock: OFF',
    en: 'Mock: OFF',
  },
};
