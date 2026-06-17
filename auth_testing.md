# Auth Testing Playbook (saved from integration playbook)

See /app/memory/test_credentials.md for credentials seeding.

## Steps
1. Seed user + session via mongosh (see test_credentials.md)
2. Test backend with bearer token:
   `curl -H "Authorization: Bearer $TOKEN" $REACT_APP_BACKEND_URL/api/auth/me`
3. Browser: set session_token cookie (httpOnly, secure, samesite=None, path=/, domain=app host)
4. Verify cookies are sent with credentials: include on /api/auth/me

## Checklist
- [x] User has user_id (custom UUID)
- [x] Sessions stored in user_sessions with expires_at timezone-aware
- [x] /api/auth/me returns user data
- [x] Logout clears cookie + deletes session
- [x] /api/generate, /api/history endpoints require auth
