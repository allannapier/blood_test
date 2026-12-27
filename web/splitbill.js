// Calls the Blood module. A [u8] parameter crosses the boundary as (pointer, length).
export async function load(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes);
  const e = instance.exports;
  e.__wasm_call_ctors();

  const alloc = (n) => {
    const p = e.blood_alloc(n, 16) >>> 0;
    if (!p) throw new Error('out of memory');
    return p;
  };

  return function report(text) {
    const input = new TextEncoder().encode(text);
    const inSize = input.length || 1;
    const inPtr = alloc(inSize);
    new Uint8Array(e.memory.buffer).set(input, inPtr);
    let size = 4096;
    for (;;) {
      const outPtr = alloc(size);
      const need = Number(e.splitbill_report(inPtr, input.length, outPtr, size));
      // Read the buffer after the call: memory may have grown.
      const json = need <= size
        ? new TextDecoder().decode(new Uint8Array(e.memory.buffer, outPtr, need))
        : null;
      e.blood_free(outPtr, size);
      if (json !== null) {
        e.blood_free(inPtr, inSize);
        return JSON.parse(json);
      }
      size = need;
    }
  };
}
