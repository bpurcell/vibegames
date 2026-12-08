import { buildMesh } from "./model.mjs";
self.onmessage = ({ data }) => {
  try {
    const result = buildMesh(data.blank, data.cuts, data.resolution);
    self.postMessage({ id: data.id, ...result }, [result.positions.buffer]);
  } catch (e) {
    self.postMessage({ id: data.id, error: e.message });
  }
};
