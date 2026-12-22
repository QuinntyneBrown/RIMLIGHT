// Shader vector counts shared with the facial animation writer. See issues 076.

const headTurnSamples = 20;
const faceDesignVectors = 15 + headTurnSamples / 4;
const faceMotionVectors = 4;

export { faceDesignVectors, faceMotionVectors, headTurnSamples }
