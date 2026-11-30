export async function onRequest(context) {
  return Response.json({
    status: "ok",
    version: "1.0.0",
    time: new Date().toISOString(),
  }, {
    headers: { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; frame-ancestors 'none'" },
  });
}
