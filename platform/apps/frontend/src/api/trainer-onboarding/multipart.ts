// ONE multipart body: the DTO's fields + an optional `proof` file. null is sent as "",
// undefined (e.g. the unused half of a city choice) is left out, a list (e.g. skills) as ONE
// JSON string field. No Content-Type header needed: the browser sets the boundary.
export function toProofFormData(dto: object, proof: File | null): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(dto)) {
    if (value === undefined) continue;
    form.append(key, value === null ? "" : Array.isArray(value) ? JSON.stringify(value) : String(value));
  }
  if (proof) form.append("proof", proof, proof.name);
  return form;
}
