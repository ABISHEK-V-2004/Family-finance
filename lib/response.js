// Mirrors the old backend's ApiResponse<T> shape so the frontend's
// axios interceptor (which unwraps { success, message, data }) keeps
// working unchanged.
const { NextResponse } = require("next/server");

function ok(data, message = "Success", status = 200) {
  return NextResponse.json({ success: true, message, data, status }, { status });
}

function fail(message, status = 400) {
  return NextResponse.json({ success: false, message, data: null, status }, { status });
}

module.exports = { ok, fail };
