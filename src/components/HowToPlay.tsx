interface HowToPlayProps {
  open: boolean
  onClose: () => void
}

export function HowToPlay({ open, onClose }: HowToPlayProps) {
  if (!open) {
    return null
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-to-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="how-to-title">How to Play</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close how to play">
            ×
          </button>
        </div>
        <ol className="rules-list">
          <li>Two players share this device. Blue is X, Red is O, and Blue starts the first match.</li>
          <li>Each player has exactly three pawns on a 3×3 board.</li>
          <li>Placement: take turns putting one pawn on any empty cell. A win is checked after every placement.</li>
          <li>When all six pawns are down, the movement phase begins automatically.</li>
          <li>Movement: select one of your pawns, then move it to any empty cell. Distance does not matter.</li>
          <li>You may change your selection before confirming a destination. You cannot move, capture, or swap with the other player’s pawns.</li>
          <li>Each turn lasts 20 seconds. If time runs out, that player loses immediately.</li>
          <li>Win by lining up all three of your pawns horizontally, vertically, or diagonally.</li>
          <li>If the same board with the same player to move appears three times, the match is a draw.</li>
          <li>The starting player alternates after every completed match.</li>
        </ol>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
