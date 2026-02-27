// Minesweeper Game Logic

export type Difficulty = 'easy' | 'medium' | 'hard'

export interface GridConfig {
  width: number
  height: number
  mines: number
}

export type CellMark = 'none' | 'flag' | 'question'

export interface Cell {
  isMine: boolean
  isRevealed: boolean
  isFlagged: boolean
  isQuestion: boolean
  mark: CellMark
  adjacentMines: number
}

export interface MinesweeperBoard {
  cells: Cell[][]
  width: number
  height: number
  totalMines: number
  flagsUsed: number
  gameOver: boolean
  won: boolean
  firstClick: boolean
}

// Grid configurations for each difficulty
export const GRID_CONFIGS: Record<Difficulty, GridConfig> = {
  easy: { width: 8, height: 8, mines: 10 },
  medium: { width: 12, height: 12, mines: 22 },
  hard: { width: 16, height: 16, mines: 52 }
}

// Difficulty multipliers for scoring
export const DIFFICULTY_MULTIPLIER: Record<Difficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3
}

// Max time for bonus (5 minutes)
export const MAX_TIME_BONUS = 300

export function createBoard(difficulty: Difficulty): MinesweeperBoard {
  const config = GRID_CONFIGS[difficulty]
  const cells: Cell[][] = []

  for (let y = 0; y < config.height; y++) {
    cells[y] = []
    for (let x = 0; x < config.width; x++) {
      cells[y][x] = {
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        isQuestion: false,
        mark: 'none',
        adjacentMines: 0
      }
    }
  }

  return {
    cells,
    width: config.width,
    height: config.height,
    totalMines: config.mines,
    flagsUsed: 0,
    gameOver: false,
    won: false,
    firstClick: true
  }
}

export function placeMines(board: MinesweeperBoard, safeX: number, safeY: number): void {
  // Place mines randomly, avoiding the first clicked cell and its neighbors
  const safeZone = new Set<string>()
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      safeZone.add(`${safeX + dx},${safeY + dy}`)
    }
  }

  let minesPlaced = 0
  while (minesPlaced < board.totalMines) {
    const x = Math.floor(Math.random() * board.width)
    const y = Math.floor(Math.random() * board.height)

    if (!board.cells[y][x].isMine && !safeZone.has(`${x},${y}`)) {
      board.cells[y][x].isMine = true
      minesPlaced++
    }
  }

  // Calculate adjacent mine counts
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      if (!board.cells[y][x].isMine) {
        board.cells[y][x].adjacentMines = countAdjacentMines(board, x, y)
      }
    }
  }
}

function countAdjacentMines(board: MinesweeperBoard, x: number, y: number): number {
  let count = 0
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && nx < board.width && ny >= 0 && ny < board.height) {
        if (board.cells[ny][nx].isMine) count++
      }
    }
  }
  return count
}

export function revealCell(board: MinesweeperBoard, x: number, y: number): boolean {
  if (board.gameOver) return false
  if (x < 0 || x >= board.width || y < 0 || y >= board.height) return false

  const cell = board.cells[y][x]
  if (cell.isRevealed || cell.isFlagged) return false

  // First click - place mines
  if (board.firstClick) {
    placeMines(board, x, y)
    board.firstClick = false
  }

  cell.isRevealed = true

  // Hit a mine - game over
  if (cell.isMine) {
    board.gameOver = true
    board.won = false
    revealAllMines(board)
    return true
  }

  // Auto-reveal adjacent cells if no adjacent mines
  if (cell.adjacentMines === 0) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx !== 0 || dy !== 0) {
          revealCell(board, x + dx, y + dy)
        }
      }
    }
  }

  // Check win condition
  checkWin(board)

  return false
}

export function toggleFlag(board: MinesweeperBoard, x: number, y: number): void {
  if (board.gameOver) return
  if (x < 0 || x >= board.width || y < 0 || y >= board.height) return

  const cell = board.cells[y][x]
  if (cell.isRevealed) return

  // Cycle through: none -> flag -> question -> none
  if (cell.mark === 'none') {
    cell.mark = 'flag'
    cell.isFlagged = true
    cell.isQuestion = false
    board.flagsUsed++
  } else if (cell.mark === 'flag') {
    cell.mark = 'question'
    cell.isFlagged = false
    cell.isQuestion = true
    board.flagsUsed--
  } else {
    cell.mark = 'none'
    cell.isFlagged = false
    cell.isQuestion = false
  }
}

function revealAllMines(board: MinesweeperBoard): void {
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      if (board.cells[y][x].isMine) {
        board.cells[y][x].isRevealed = true
      }
    }
  }
}

function checkWin(board: MinesweeperBoard): void {
  let unrevealedSafeCells = 0
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      const cell = board.cells[y][x]
      if (!cell.isMine && !cell.isRevealed) {
        unrevealedSafeCells++
      }
    }
  }

  if (unrevealedSafeCells === 0) {
    board.gameOver = true
    board.won = true
  }
}

export function calculateScore(difficulty: Difficulty, timeSeconds: number, won: boolean): number {
  if (!won) return 0

  const config = GRID_CONFIGS[difficulty]
  const baseScore = config.width * config.height * DIFFICULTY_MULTIPLIER[difficulty]
  const timeBonus = Math.max(0, (MAX_TIME_BONUS - timeSeconds) * 10)

  return Math.floor(baseScore + timeBonus)
}

export function getRemainingFlags(board: MinesweeperBoard): number {
  return board.totalMines - board.flagsUsed
}
