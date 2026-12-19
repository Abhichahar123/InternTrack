#!/usr/bin/env bash
# End-to-end smoke test of the API using curl.
# Needs: bash (Git Bash on Windows), curl, jq, node, and the API running (npm run dev:server).
# Usage: bash scripts/smoke-test.sh            (or API=http://host:port/api bash scripts/smoke-test.sh)
# It registers two brand-new users each run, so it can be run repeatedly.
API=${API:-http://localhost:5000/api}
PASS=0; FAIL=0
STAMP=$(date +%s)
EMAIL_A="asha.$STAMP@example.com"
EMAIL_B="ravi.$STAMP@example.com"

# call <expected-status> <description> <curl args...>; body ends up in $BODY
call() {
  local expected=$1 desc=$2; shift 2
  local out status
  out=$(curl -s -w '\n%{http_code}' "$@")
  status=$(echo "$out" | tail -n1)
  BODY=$(echo "$out" | sed '$d')
  if [ "$status" = "$expected" ]; then PASS=$((PASS+1)); r=PASS; else FAIL=$((FAIL+1)); r=FAIL; fi
  printf '%s  %-58s expected %s got %s\n      %s\n' "$r" "$desc" "$expected" "$status" "$(echo "$BODY" | cut -c1-200)"
}
json() { echo "$BODY" | jq -r "$1"; }
J=(-H 'Content-Type: application/json')
# YYYY-MM-DD for today + N days (uses node so it works on Linux, macOS and Windows)
day() { node -e "const d = new Date(); d.setUTCDate(d.getUTCDate() + Number(process.argv[1])); console.log(d.toISOString().slice(0, 10))" -- "$1"; }

echo "== Health"
call 200 "GET /health" "$API/health"

echo "== Auth"
call 201 "register user A" -X POST "${J[@]}" -d "{\"name\":\"Asha\",\"email\":\"$EMAIL_A\",\"password\":\"secret123\"}" "$API/auth/register"
echo "      password in response? $(json '.data.user.password // "no"')"
call 409 "register A again (duplicate email)" -X POST "${J[@]}" -d "{\"name\":\"Asha\",\"email\":\"$EMAIL_A\",\"password\":\"secret123\"}" "$API/auth/register"
call 400 "register with invalid data" -X POST "${J[@]}" -d '{"name":"","email":"bad","password":"1"}' "$API/auth/register"
call 201 "register user B" -X POST "${J[@]}" -d "{\"name\":\"Ravi\",\"email\":\"$EMAIL_B\",\"password\":\"secret123\"}" "$API/auth/register"
TOKEN_B=$(json .data.token)
call 401 "login A wrong password" -X POST "${J[@]}" -d "{\"email\":\"$EMAIL_A\",\"password\":\"nope123\"}" "$API/auth/login"
call 200 "login A" -X POST "${J[@]}" -d "{\"email\":\"$EMAIL_A\",\"password\":\"secret123\"}" "$API/auth/login"
TOKEN_A=$(json .data.token)
A=(-H "Authorization: Bearer $TOKEN_A")
B=(-H "Authorization: Bearer $TOKEN_B")
call 200 "GET /auth/me with token" "${A[@]}" "$API/auth/me"
call 401 "GET /auth/me without token" "$API/auth/me"
call 401 "GET /auth/me with tampered token" -H "Authorization: Bearer ${TOKEN_A}x" "$API/auth/me"

echo "== Create"
call 201 "create Google (deadline in 2 days)" -X POST "${A[@]}" "${J[@]}" -d "{\"company\":\"Google\",\"role\":\"SWE Intern\",\"jobLink\":\"https://careers.google.com/1\",\"deadline\":\"$(day +2)\"}" "$API/applications"
ID_GOOGLE=$(json .data._id)
call 201 "create Microsoft (Interview, deadline in 20 days)" -X POST "${A[@]}" "${J[@]}" -d "{\"company\":\"Microsoft\",\"role\":\"SDE Intern\",\"status\":\"Interview\",\"deadline\":\"$(day +20)\"}" "$API/applications"
ID_MS=$(json .data._id)
call 201 "create Goldman Sachs (Interview)" -X POST "${A[@]}" "${J[@]}" -d '{"company":"Goldman Sachs","role":"Analyst","status":"Interview"}' "$API/applications"
call 201 "create as user B" -X POST "${B[@]}" "${J[@]}" -d '{"company":"Google","role":"PM"}' "$API/applications"
call 400 "create without company" -X POST "${A[@]}" "${J[@]}" -d '{"role":"Intern"}' "$API/applications"
call 400 "create with invalid jobLink" -X POST "${A[@]}" "${J[@]}" -d '{"company":"X","role":"Y","jobLink":"htp:/bad"}' "$API/applications"
call 400 "create with invalid status" -X POST "${A[@]}" "${J[@]}" -d '{"company":"X","role":"Y","status":"Ghosted"}' "$API/applications"
call 401 "create without token" -X POST "${J[@]}" -d '{"company":"X","role":"Y"}' "$API/applications"

echo "== List / filter / search"
call 200 "list A's applications" "${A[@]}" "$API/applications"
echo "      count: $(json '.data | length')  companies: $(json '[.data[].company] | join(", ")')"
call 200 "filter ?status=Interview" "${A[@]}" "$API/applications?status=Interview"
echo "      count: $(json '.data | length')  companies: $(json '[.data[].company] | join(", ")')"
call 200 "search ?search=goo" "${A[@]}" "$API/applications?search=goo"
echo "      count: $(json '.data | length')  companies: $(json '[.data[].company] | join(", ")')"
call 200 "filter + search ?status=Interview&search=GOLD" "${A[@]}" "$API/applications?status=Interview&search=GOLD"
echo "      count: $(json '.data | length')  companies: $(json '[.data[].company] | join(", ")')"
call 400 "filter with invalid status" "${A[@]}" "$API/applications?status=Ghosted"

echo "== Read / update"
call 200 "GET one (owner)" "${A[@]}" "$API/applications/$ID_GOOGLE"
call 404 "GET one as other user" "${B[@]}" "$API/applications/$ID_GOOGLE"
call 400 "GET with invalid id" "${A[@]}" "$API/applications/123abc"
call 404 "GET with valid but unknown id" "${A[@]}" "$API/applications/64b7f0c2a1b2c3d4e5f60718"
call 200 "PUT update Google -> Assessment + notes" -X PUT "${A[@]}" "${J[@]}" -d '{"status":"Assessment","notes":"Online test on Friday"}' "$API/applications/$ID_GOOGLE"
echo "      status: $(json .data.status)  notes: $(json .data.notes)"
call 400 "PUT with empty company" -X PUT "${A[@]}" "${J[@]}" -d '{"company":"  "}' "$API/applications/$ID_GOOGLE"
call 404 "PUT as other user" -X PUT "${B[@]}" "${J[@]}" -d '{"status":"Offer"}' "$API/applications/$ID_GOOGLE"

echo "== Stats"
call 200 "GET /applications/stats" "${A[@]}" "$API/applications/stats"
echo "      total: $(json .data.total)  byStatus: $(json '.data.byStatus | tojson')"
echo "      upcoming (next 7 days): $(json '[.data.upcomingDeadlines[].company] | join(", ")')"

echo "== Delete"
call 404 "DELETE as other user" -X DELETE "${B[@]}" "$API/applications/$ID_MS"
call 200 "DELETE Microsoft (owner)" -X DELETE "${A[@]}" "$API/applications/$ID_MS"
call 404 "GET deleted application" "${A[@]}" "$API/applications/$ID_MS"
call 200 "stats after delete" "${A[@]}" "$API/applications/stats"
echo "      total: $(json .data.total)  byStatus: $(json '.data.byStatus | tojson')"

echo "== Other error cases"
call 404 "unknown route" "$API/nope"
call 400 "malformed JSON body" -X POST "${J[@]}" -d '{"email":' "$API/auth/login"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
