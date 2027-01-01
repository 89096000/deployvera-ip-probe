# deployvera-ip-probe

Tiny zero-dependency Node app used to verify the egress IP, geolocation
and ASN of a DeployVera free-plan deployment. `GET /` returns JSON,
`GET /health` returns `ok`. Listens on `0.0.0.0:$PORT` (default 3000).
