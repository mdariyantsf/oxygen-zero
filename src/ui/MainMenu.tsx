import { useGame } from '../game/store'

export function MainMenu() {
  const startGame = useGame((s) => s.startGame)
  return (
    <div className="menu-overlay">
      <div className="menu-card">
        <h1 className="menu-title">OXYGEN ZERO</h1>
        <p className="menu-tagline">Every Plant Keeps You Alive.</p>
        <p className="menu-desc">
          Verdant Valley is dying. Examine plants, diagnose their diseases from real evidence,
          and treat them before the ecosystem — and your air — runs out.
        </p>
        <button className="btn-primary" onClick={startGame}>
          New Game
        </button>
        <div className="menu-controls">
          <span>WASD — move</span>
          <span>Shift — sprint</span>
          <span>Drag mouse — camera</span>
          <span>Click plant — inspect</span>
          <span>M / J — map / journal</span>
          <span>Esc — pause</span>
        </div>
      </div>
    </div>
  )
}
