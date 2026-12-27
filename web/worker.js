import { load } from './kernels.js';

let kernels;

onmessage = async ({ data }) => {
  try {
    if (data.wasm) {
      kernels = await load(data.wasm);
      postMessage({});
      return;
    }
    const { mode, view, row0, rows } = data;
    const counts = kernels[mode](view, row0, rows);
    postMessage({ counts }, [counts.buffer]);
  } catch (err) {
    postMessage({ error: err.message });
  }
};
