import {
  Difficulty,
  MinesweeperBoard,
  createBoard,
  revealCell,
  toggleFlag,
  calculateScore,
  getRemainingFlags,
  GRID_CONFIGS
} from '../data/MinesweeperLogic'

// Cyberpunk colors - high contrast for playability
const COLORS = {
  pink: 0xFF10F0,
  blue: 0x00D4FF,
  darkBg: 0x0a0a0a,
  darkCell: 0x3a3a4a,      // Unrevealed cells - lighter
  revealedCell: 0x1a1a2a,  // Revealed cells - darker
  white: 0xFFFFFF,
  red: 0xFF2E2E,
  yellow: 0xFFE135
}

// Number colors for adjacent mine counts (cyberpunk style)
const NUMBER_COLORS: Record<number, string> = {
  1: '#00D4FF',  // blue
  2: '#39FF14',  // green
  3: '#FF10F0',  // pink
  4: '#9D00FF',  // purple
  5: '#FF6B35',  // orange
  6: '#00CED1',  // teal
  7: '#FFE135',  // yellow
  8: '#FF2E2E',  // red
}

const BOMB_IMAGE = 'https://remix.gg/blob/added9dc-afbe-49ed-9d03-269a12764316/bizarrebeasts-bomb-NYrCDfCYwrjTAaKGTCODG35qd3jtFP.webp?IkZy'

interface GameSettings {
  difficulty: Difficulty
}

export class MinesweeperGameScene extends Phaser.Scene {
  private board!: MinesweeperBoard
  private difficulty!: Difficulty
  private startTime: number = 0
  private timerText!: Phaser.GameObjects.Text
  private flagsText!: Phaser.GameObjects.Text
  private timerEvent!: Phaser.Time.TimerEvent
  private gridContainer!: Phaser.GameObjects.Container
  private cellGraphics: Phaser.GameObjects.Graphics[][] = []
  private cellContent: (Phaser.GameObjects.Text | Phaser.GameObjects.Image | null)[][] = []
  private cellSize: number = 40
  private isDragging: boolean = false
  private dragStartX: number = 0
  private dragStartY: number = 0
  private longPressTimer: Phaser.Time.TimerEvent | null = null
  private pressedCell: { x: number, y: number } | null = null

  constructor() {
    super({ key: 'MinesweeperGameScene' })
  }

  preload() {
    this.load.image('bomb', BOMB_IMAGE)
    this.createGradientTextures()
  }

  private createGradientTextures() {
    this.createGradientTexture('gradientBtn', 180, 55)
  }

  private createGradientTexture(key: string, w: number, h: number) {
    // Remove existing texture to handle Remix restarts
    if (this.textures.exists(key)) {
      this.textures.remove(key)
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    const gradient = ctx.createLinearGradient(0, 0, w, 0)
    gradient.addColorStop(0, '#FF10F0')
    gradient.addColorStop(1, '#00D4FF')

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    this.textures.addCanvas(key, canvas)
  }

  init(data: GameSettings) {
    this.difficulty = data.difficulty || 'easy'
    // Clear state from previous session (important for Remix restarts)
    this.cellGraphics = []
    this.cellContent = []
    this.longPressTimer = null
    this.pressedCell = null
    this.isDragging = false
    this.startTime = 0
  }

  create() {
    const { width, height } = this.cameras.main

    // Create board
    this.board = createBoard(this.difficulty)
    this.startTime = Date.now()

    // Background
    this.createBackground()

    // Header
    this.createHeader()

    // Grid
    this.createGrid()

    // Setup pan/drag for scrollable grid
    this.setupPanControls()

    // Timer
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: this.updateTimer,
      callbackScope: this,
      loop: true
    })

    // Branding
    this.createBranding()
  }

  private createBackground() {
    const { width, height } = this.cameras.main
    const bg = this.add.graphics()
    bg.fillStyle(COLORS.darkBg, 1)
    bg.fillRect(0, 0, width, height)

    // Cyberpunk grid lines
    bg.lineStyle(1, 0x2a2a3a, 0.3)
    for (let y = 0; y < height; y += 40) {
      bg.moveTo(0, y)
      bg.lineTo(width, y)
    }
    for (let x = 0; x < width; x += 40) {
      bg.moveTo(x, 0)
      bg.lineTo(x, height)
    }
    bg.strokePath()
  }

  private createHeader() {
    const { width } = this.cameras.main

    // Timer - left
    this.timerText = this.add.text(24, 16, '0:00', {
      fontFamily: '"Joti One"',
      fontSize: '36px',
      color: '#00D4FF',
    })

    // Flags remaining - right
    const remaining = getRemainingFlags(this.board)
    this.flagsText = this.add.text(width - 24, 16, `🚩 ${remaining}`, {
      fontFamily: '"Joti One"',
      fontSize: '32px',
      color: '#FF10F0',
    })
    this.flagsText.setOrigin(1, 0)

    // Difficulty indicator - center
    const config = GRID_CONFIGS[this.difficulty]
    const infoText = this.add.text(width / 2, 20, `${config.width}×${config.height} ${this.difficulty.toUpperCase()}`, {
      fontFamily: '"Joti One"',
      fontSize: '24px',
      color: '#FFE135',
    })
    infoText.setOrigin(0.5, 0)
  }

  private updateTimer() {
    const elapsed = Math.floor((Date.now() - this.startTime) / 1000)
    const mins = Math.floor(elapsed / 60)
    const secs = elapsed % 60
    this.timerText.setText(`${mins}:${secs.toString().padStart(2, '0')}`)
  }

  private createGrid() {
    const { width, height } = this.cameras.main

    // Calculate cell size to fit screen - maximize grid size for mobile playability
    const headerHeight = 70
    const footerHeight = 60
    const availableHeight = height - headerHeight - footerHeight
    const availableWidth = width - 24  // Minimal padding like sudoku

    const config = GRID_CONFIGS[this.difficulty]

    // Use maximum available space (like sudoku does)
    this.cellSize = Math.min(
      availableWidth / config.width,
      availableHeight / config.height
    )

    const gridWidth = this.cellSize * config.width
    const gridHeight = this.cellSize * config.height

    // Center grid
    const startX = (width - gridWidth) / 2
    const startY = headerHeight + (availableHeight - gridHeight) / 2

    // Create container for grid (allows panning)
    this.gridContainer = this.add.container(0, 0)

    // Grid background - darker for contrast
    const gridBg = this.add.graphics()
    gridBg.fillStyle(0x151520, 1)
    gridBg.fillRoundedRect(startX - 4, startY - 4, gridWidth + 8, gridHeight + 8, 8)
    this.gridContainer.add(gridBg)

    // Border - brighter for visibility
    const border = this.add.graphics()
    border.lineStyle(3, 0x5a5a7a, 1)
    border.strokeRoundedRect(startX - 4, startY - 4, gridWidth + 8, gridHeight + 8, 8)
    this.gridContainer.add(border)

    // Create cells
    for (let y = 0; y < config.height; y++) {
      this.cellGraphics[y] = []
      this.cellContent[y] = []

      for (let x = 0; x < config.width; x++) {
        const cellX = startX + x * this.cellSize
        const cellY = startY + y * this.cellSize

        // Cell background
        const cellBg = this.add.graphics()
        cellBg.fillStyle(COLORS.darkCell, 1)
        cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)
        this.gridContainer.add(cellBg)
        this.cellGraphics[y][x] = cellBg

        this.cellContent[y][x] = null

        // Hit area
        const hitArea = this.add.rectangle(
          cellX + this.cellSize / 2,
          cellY + this.cellSize / 2,
          this.cellSize - 2,
          this.cellSize - 2,
          0x000000, 0
        )
        hitArea.setInteractive({ useHandCursor: true })
        hitArea.setData('cellX', x)
        hitArea.setData('cellY', y)

        // Tap to reveal
        hitArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          this.pressedCell = { x, y }
          this.isDragging = false
          this.dragStartX = pointer.x
          this.dragStartY = pointer.y

          // Long press for flag
          this.longPressTimer = this.time.delayedCall(400, () => {
            if (this.pressedCell && !this.isDragging) {
              this.handleFlag(this.pressedCell.x, this.pressedCell.y)
              this.pressedCell = null
            }
          })
        })

        hitArea.on('pointermove', (pointer: Phaser.Input.Pointer) => {
          const dx = Math.abs(pointer.x - this.dragStartX)
          const dy = Math.abs(pointer.y - this.dragStartY)
          if (dx > 10 || dy > 10) {
            this.isDragging = true
            if (this.longPressTimer) {
              this.longPressTimer.destroy()
              this.longPressTimer = null
            }
          }
        })

        hitArea.on('pointerup', () => {
          if (this.longPressTimer) {
            this.longPressTimer.destroy()
            this.longPressTimer = null
          }

          if (this.pressedCell && !this.isDragging) {
            this.handleReveal(this.pressedCell.x, this.pressedCell.y)
          }
          this.pressedCell = null
        })

        this.gridContainer.add(hitArea)
      }
    }
  }

  private setupPanControls() {
    // For larger grids, allow panning
    const config = GRID_CONFIGS[this.difficulty]
    const { width, height } = this.cameras.main

    const gridWidth = this.cellSize * config.width
    const gridHeight = this.cellSize * config.height

    // Only enable panning if grid is larger than viewport
    if (gridWidth > width - 40 || gridHeight > height - 150) {
      this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        if (pointer.isDown && this.isDragging) {
          this.gridContainer.x += pointer.velocity.x * 0.5
          this.gridContainer.y += pointer.velocity.y * 0.5

          // Clamp to bounds
          const maxX = 20
          const minX = width - gridWidth - 20
          const maxY = 80
          const minY = height - gridHeight - 80

          this.gridContainer.x = Phaser.Math.Clamp(this.gridContainer.x, Math.min(minX, maxX), Math.max(minX, maxX))
          this.gridContainer.y = Phaser.Math.Clamp(this.gridContainer.y, Math.min(minY, maxY), Math.max(minY, maxY))
        }
      })
    }
  }

  private handleReveal(x: number, y: number) {
    if (this.board.gameOver) return
    if (this.board.cells[y][x].mark === 'flag') return  // Can't reveal flagged cells

    const hitMine = revealCell(this.board, x, y)
    this.updateAllCells()

    if (this.board.gameOver) {
      this.timerEvent.destroy()

      if (hitMine) {
        // Show explosion effect
        this.showExplosion(x, y)
        this.time.delayedCall(1500, () => this.endGame())
      } else {
        // Won!
        this.time.delayedCall(500, () => this.endGame())
      }
    }
  }

  private handleFlag(x: number, y: number) {
    if (this.board.gameOver) return
    if (this.board.cells[y][x].isRevealed) return

    toggleFlag(this.board, x, y)
    this.updateCell(x, y)
    this.updateFlagsDisplay()
  }

  private updateAllCells() {
    for (let y = 0; y < this.board.height; y++) {
      for (let x = 0; x < this.board.width; x++) {
        this.updateCell(x, y)
      }
    }
  }

  private updateCell(x: number, y: number) {
    const cell = this.board.cells[y][x]
    const cellBg = this.cellGraphics[y][x]
    const config = GRID_CONFIGS[this.difficulty]
    const { width, height } = this.cameras.main

    const headerHeight = 70
    const footerHeight = 60
    const availableHeight = height - headerHeight - footerHeight
    const gridWidth = this.cellSize * config.width
    const gridHeight = this.cellSize * config.height
    const startX = (width - gridWidth) / 2
    const startY = headerHeight + (availableHeight - gridHeight) / 2

    const cellX = startX + x * this.cellSize
    const cellY = startY + y * this.cellSize

    // Clear previous content
    if (this.cellContent[y][x]) {
      this.cellContent[y][x]!.destroy()
      this.cellContent[y][x] = null
    }

    cellBg.clear()

    if (cell.isRevealed) {
      if (cell.isMine) {
        // Bomb - red background
        cellBg.fillStyle(0x7f1d1d, 1)
        cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)

        // Bomb image
        const bombImg = this.add.image(
          cellX + this.cellSize / 2,
          cellY + this.cellSize / 2,
          'bomb'
        )
        bombImg.setDisplaySize(this.cellSize * 0.7, this.cellSize * 0.7)
        this.gridContainer.add(bombImg)
        this.cellContent[y][x] = bombImg
      } else {
        // Revealed safe cell
        cellBg.fillStyle(COLORS.revealedCell, 1)
        cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)

        if (cell.adjacentMines > 0) {
          const numText = this.add.text(
            cellX + this.cellSize / 2,
            cellY + this.cellSize / 2,
            cell.adjacentMines.toString(),
            {
              fontFamily: '"Joti One"',
              fontSize: `${this.cellSize * 0.6}px`,
              color: NUMBER_COLORS[cell.adjacentMines] || '#FFFFFF',
            }
          )
          numText.setOrigin(0.5)
          this.gridContainer.add(numText)
          this.cellContent[y][x] = numText
        }
      }
    } else if (cell.mark === 'flag') {
      // Flagged cell
      cellBg.fillStyle(COLORS.darkCell, 1)
      cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)

      const flagText = this.add.text(
        cellX + this.cellSize / 2,
        cellY + this.cellSize / 2,
        '🚩',
        {
          fontSize: `${this.cellSize * 0.5}px`,
        }
      )
      flagText.setOrigin(0.5)
      this.gridContainer.add(flagText)
      this.cellContent[y][x] = flagText
    } else if (cell.mark === 'question') {
      // Question mark cell
      cellBg.fillStyle(COLORS.darkCell, 1)
      cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)

      const questionText = this.add.text(
        cellX + this.cellSize / 2,
        cellY + this.cellSize / 2,
        '?',
        {
          fontFamily: '"Joti One"',
          fontSize: `${this.cellSize * 0.6}px`,
          color: '#FFE135',  // Yellow
        }
      )
      questionText.setOrigin(0.5)
      this.gridContainer.add(questionText)
      this.cellContent[y][x] = questionText
    } else {
      // Hidden cell
      cellBg.fillStyle(COLORS.darkCell, 1)
      cellBg.fillRoundedRect(cellX + 1, cellY + 1, this.cellSize - 2, this.cellSize - 2, 4)
    }
  }

  private updateFlagsDisplay() {
    const remaining = getRemainingFlags(this.board)
    this.flagsText.setText(`🚩 ${remaining}`)
  }

  private showExplosion(x: number, y: number) {
    // Screen shake
    this.cameras.main.shake(300, 0.01)
  }

  private endGame() {
    const timeSeconds = Math.floor((Date.now() - this.startTime) / 1000)
    const score = calculateScore(this.difficulty, timeSeconds, this.board.won)

    this.scene.start('ResultsScene', {
      score,
      difficulty: this.difficulty,
      timeSeconds,
      won: this.board.won
    })
  }

  private createBranding() {
    const { width, height } = this.cameras.main

    const branding = this.add.text(width / 2, height - 25, 'A BizarreBeasts ($BB) Game', {
      fontFamily: '"Joti One"',
      fontSize: '16px',
      color: '#00D4FF',
    })
    branding.setOrigin(0.5)
  }
}
