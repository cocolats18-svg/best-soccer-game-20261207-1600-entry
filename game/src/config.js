// Harbour Lights Cup — tuning numbers for the whole match.
// One place for every magic number so balancing never means hunting
// through the simulation, the renderer and the AI separately.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  // The pitch sits below the scoreboard strip and above the bottom stand.
  pitch: { x: 48, y: 108, width: 1184, height: 592 },
  goalDepth: 34,
  goalHalfWidth: 78,
  ballRadius: 11,
  playerRadius: 17,
  matchSeconds: 120,
  winGoals: 3,
  goalCelebrationSeconds: 3,
  walkSpeed: 235,
  sprintSpeed: 330,
  aiSpeed: 215,
  ballFriction: 0.92,
  ballMaxSpeed: 780,
  passSpeed: 520,
  shotSpeed: 720,
  staminaDrain: 26,
  staminaRegen: 13,
  teams: {
    home: { name: 'Coral Strikers', short: 'COR', shirt: '#ff6b4a', shorts: '#ffffff', trim: '#7a1f0e' },
    away: { name: 'Teal Rovers', short: 'TEA', shirt: '#0fb5a3', shorts: '#123b36', trim: '#e8fff9' },
  },
};
