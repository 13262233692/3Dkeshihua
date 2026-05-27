self.onmessage = function (e) {
  const { atomsA, atomsB, matrixA, matrixB } = e.data;

  if (!atomsA || !atomsB || atomsA.length === 0 || atomsB.length === 0) {
    self.postMessage({ distance: null, atomA: null, atomB: null });
    return;
  }

  const posA = new Float32Array(3);
  const posB = new Float32Array(3);

  let minDistSq = Infinity;
  let closestAIdx = 0;
  let closestBIdx = 0;

  for (let i = 0; i < atomsA.length; i++) {
    const a = atomsA[i];
    posA[0] = a.x * matrixA[0] + a.y * matrixA[4] + a.z * matrixA[8] + matrixA[12];
    posA[1] = a.x * matrixA[1] + a.y * matrixA[5] + a.z * matrixA[9] + matrixA[13];
    posA[2] = a.x * matrixA[2] + a.y * matrixA[6] + a.z * matrixA[10] + matrixA[14];

    for (let j = 0; j < atomsB.length; j++) {
      const b = atomsB[j];
      posB[0] = b.x * matrixB[0] + b.y * matrixB[4] + b.z * matrixB[8] + matrixB[12];
      posB[1] = b.x * matrixB[1] + b.y * matrixB[5] + b.z * matrixB[9] + matrixB[13];
      posB[2] = b.x * matrixB[2] + b.y * matrixB[6] + b.z * matrixB[10] + matrixB[14];

      const dx = posA[0] - posB[0];
      const dy = posA[1] - posB[1];
      const dz = posA[2] - posB[2];
      const distSq = dx * dx + dy * dy + dz * dz;

      if (distSq < minDistSq) {
        minDistSq = distSq;
        closestAIdx = i;
        closestBIdx = j;
      }
    }
  }

  const distance = Math.sqrt(minDistSq);

  self.postMessage({
    distance,
    atomA: atomsA[closestAIdx],
    atomB: atomsB[closestBIdx]
  });
};
