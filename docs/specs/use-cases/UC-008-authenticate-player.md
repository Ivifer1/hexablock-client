# UC-008 Authenticate or register a player account

| Field | Value |
| --- | --- |
| ID | UC-008 |
| Primary actor | Player |
| Goal | Sign in with an existing account, create a new account, or continue playing without an account |
| Status | Draft |
| Linked requirements | FR-028, FR-029, C-004, C-008 |
| Entities | — |

## Preconditions
- The Player opens Login from Inicio (`HOME`) or Ajustes (`SETTINGS`).

## Trigger
- The Player enters Login and interacts with the sign-in form, switches to Register, chooses to play without an account, or navigates back.

## Main success scenario (Sign in)
1. System displays the Login header with a back button and title (`login.title`), empty identifier (`login.identifier`) and masked password (`login.password`) fields, a disabled primary submit button (`login.submit`), a link to Register (`login.register_link`), and a secondary "Play without an account" button (`login.guest`).
2. Player enters an identifier and password.
3. System enables the primary submit button when both required fields are non-empty.
4. Player activates the submit button.
5. System disables inputs and the submit button, displays a loading indicator with `login.submitting`, and delegates authentication to `IAuthGatewayPort`.
6. System receives a valid authenticated session, updates the active session state, and returns directly to the origin screen (`HOME` or `SETTINGS`) without an intermediate confirmation screen.

## Alternative flows
- **A1 (at step 2, Player toggles password visibility):** 1. Player activates the visibility toggle button inside a password field (`login.password_show` / `login.password_hide`). 2. System toggles masking for that field only.
- **A2 (at step 1 or 2, Player switches to Register):** 1. Player activates `login.register_link`. 2. System displays the Register form with `register.title`, identifier (`register.identifier`), masked password (`register.password`) with rule hint (`register.password_hint`), masked password confirmation (`register.confirm`), disabled primary submit button (`register.submit`), and link back to Login (`register.login_link`). 3. Player fills all three fields and submits. 4. System validates local rules (non-empty, minimum length 8, matching confirmation), locks the form with `register.submitting`, calls `IAuthGatewayPort.register`, activates the new session on success, and navigates to Inicio (`HOME`).
- **A3 (at step 1, 2, or after any error on Login, Player chooses to play without an account):** 1. Player activates `login.guest`. 2. System returns to Inicio (`HOME`) without requiring network connectivity or an active session.
- **A4 (at step 1 or 2, Player navigates back):** 1. On Login, activating the header back button or Android hardware back returns to the origin screen (`HOME` or `SETTINGS`). 2. On Register, activating the header back button or Android hardware back returns to Login.

## Exception flows
- **E1 (at step 2 or A2, Player blurs an empty field or submits invalid local data):** 1. System keeps the form active and displays the corresponding inline field error (`common.error_empty`, `register.error_short`, or `register.error_mismatch`) next to the field without calling the gateway.
- **E2 (at step 5, Gateway rejects credentials):** 1. System unlocks the form and displays a single generic error (`login.error_credentials`) without revealing whether the account exists or echoing the password.
- **E3 (at step A2.4, Gateway reports duplicate account):** 1. System unlocks the form, preserves the typed fields, and displays `register.error_exists`.
- **E4 (at step 5 or A2.4, Network or server failure occurs):** 1. System unlocks the form and displays `login.error_network` (on Login) / `common.error_network` (on Register) for network failures, or `common.error_server` for server failures. 2. On Login, `login.guest` remains enabled and actionable.

## Postconditions
- Success (Login/Register): Active session reflects the authenticated player (`displayName`) and the user is on the destination screen (`HOME` or `SETTINGS`).
- Success (Guest): User is on `HOME` with guest session.
- Failure: Session remains unauthenticated and the UI displays the exact error reason while preserving typed values.

## Business rules
- BR-008-1: Password fields are masked by default and never appear in error messages or logs.
- BR-008-2: Submit button is disabled while any required field is empty or while a submission is in progress; duplicate submissions are blocked.
- BR-008-3: Login authentication errors use a single message (`login.error_credentials`) and never reveal whether an account exists.
- BR-008-4: "Play without an account" (`login.guest`) is always enabled on Login, including during network or server errors.
- BR-008-5: Register validates only local format rules via an injectable `IAuthValidationPolicy` (non-empty fields, minimum 8 characters, password and confirmation match); uniqueness is enforced by the gateway.
- BR-008-6: A duplicate-account error (`register.error_exists`) does not clear the typed fields.
- BR-008-7: Back navigation from Register returns to Login; back navigation from Login returns to the origin screen (`HOME` or `SETTINGS`).
- BR-008-8: All visible labels, hints, and error messages resolve through `ITextCatalog` and update immediately when the active locale changes.

## Open questions (from `03-login.md` and `04-registro.md`)
- **P-20**: Confirm whether registration requires separate username and email fields, the final password policy, and whether successful registration signs in immediately (current default) or returns to Login with `register.success`.
