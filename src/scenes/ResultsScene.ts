import { Difficulty, GRID_CONFIGS, DIFFICULTY_MULTIPLIER, MAX_TIME_BONUS } from '../data/MinesweeperLogic'
import { reportGameOver } from '../utils/RemixUtils'

// Cyberpunk colors
const COLORS = {
  pink: '#FF10F0',
  blue: '#00D4FF',
  darkBg: '#121212',
  white: '#FFFFFF',
  gray: '#D1D5DB',
  red: '#FF2E2E',
  yellow: '#FFE135'
}

interface GameResults {
  score: number
  difficulty: Difficulty
  timeSeconds: number
  won: boolean
}

export class ResultsScene extends Phaser.Scene {
  private results!: GameResults

  constructor() {
    super({ key: 'ResultsScene' })
  }

  init(data: GameResults) {
    this.results = data
  }

  preload() {
    this.createGradientTextures()
  }

  private createGradientTextures() {
    this.createGradientTexture('gradientBtnPrimary', 220, 60)
    this.createGradientTexture('gradientScoreCard', 360, 160)

    const won = this.results?.won ?? false
    if (won) {
      this.createGradientTextTexture('resultTitle', 'CLEARED!', 56)
    } else {
      this.createGradientTextTexture('resultTitle', 'BOOM!', 56)
    }
  }

  private createGradientTexture(key: string, w: number, h: number) {
    if (this.textures.exists(key)) {
      this.textures.remove(key)
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!

    const gradient = ctx.createLinearGradient(0, 0, w, 0)
    gradient.addColorStop(0, COLORS.pink)
    gradient.addColorStop(1, COLORS.blue)

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    this.textures.addCanvas(key, canvas)
  }

  private createGradientTextTexture(key: string, text: string, fontSize: number) {
    if (this.textures.exists(key)) {
      this.textures.remove(key)
    }

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!

    ctx.font = `${fontSize}px "Joti One"`
    const metrics = ctx.measureText(text)
    const w = Math.ceil(metrics.width) + 20
    const h = Math.ceil(fontSize * 1.4)

    canvas.width = w
    canvas.height = h

    const gradient = ctx.createLinearGradient(0, 0, w, 0)
    const won = this.results?.won ?? false
    if (won) {
      gradient.addColorStop(0, COLORS.pink)
      gradient.addColorStop(1, COLORS.blue)
    } else {
      gradient.addColorStop(0, COLORS.red)
      gradient.addColorStop(1, COLORS.yellow)
    }

    ctx.font = `${fontSize}px "Joti One"`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 4
    ctx.strokeText(text, w / 2, h / 2)

    ctx.fillStyle = gradient
    ctx.fillText(text, w / 2, h / 2)

    this.textures.addCanvas(key, canvas)
  }

  create() {
    this.createBackground()
    this.createContent()
  }

  private createBackground() {
    const { width, height } = this.cameras.main
    const bg = this.add.graphics()
    bg.fillStyle(0x121212, 1)
    bg.fillRect(0, 0, width, height)

    // Cyberpunk grid
    bg.lineStyle(1, 0x1a1a2a, 0.3)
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

  private createContent() {
    const { width, height } = this.cameras.main

    // Title
    const titleImg = this.add.image(width / 2, height * 0.10, 'resultTitle')
    titleImg.setOrigin(0.5)

    // Animation
    this.tweens.add({
      targets: titleImg,
      scale: { from: 0.8, to: 1 },
      duration: 500,
      ease: 'Back.easeOut'
    })

    // Score card
    const cardY = height * 0.32
    const cardW = 360
    const cardH = 160
    const borderWidth = 3

    const gradientBorder = this.add.image(width / 2, cardY, 'gradientScoreCard')
    const maskGraphics = this.make.graphics({ add: false })
    maskGraphics.fillStyle(0xffffff)
    maskGraphics.fillRoundedRect(width / 2 - cardW / 2, cardY - cardH / 2, cardW, cardH, 24)
    gradientBorder.setMask(maskGraphics.createGeometryMask())

    const innerCard = this.add.graphics()
    innerCard.fillStyle(0x1a1a2a, 1)
    innerCard.fillRoundedRect(
      width / 2 - cardW / 2 + borderWidth,
      cardY - cardH / 2 + borderWidth,
      cardW - borderWidth * 2,
      cardH - borderWidth * 2,
      21
    )

    // Score
    const won = this.results?.won ?? false
    const scoreText = this.add.text(width / 2, cardY, '0', {
      fontFamily: '"Joti One"',
      fontSize: '90px',
      color: won ? COLORS.blue : COLORS.red,
      stroke: '#000000',
      strokeThickness: 4,
    })
    scoreText.setOrigin(0.5)

    // Animate score
    this.tweens.addCounter({
      from: 0,
      to: this.results.score,
      duration: 1200,
      ease: 'Power2',
      onUpdate: (tween) => {
        scoreText.setText(Math.floor(tween.getValue() ?? 0).toString())
      },
    })

    // Points label
    const label = this.add.text(width / 2, cardY + 55, 'POINTS', {
      fontFamily: '"Joti One"',
      fontSize: '24px',
      color: COLORS.pink,
    })
    label.setOrigin(0.5)

    // Stats
    this.createStatsBreakdown()

    // Play Again button
    this.createPlayAgainButton()

    // Branding
    const branding = this.add.text(width / 2, height - 35, 'A BizarreBeasts ($BB) Game', {
      fontFamily: '"Joti One"',
      fontSize: '20px',
      color: COLORS.blue,
    })
    branding.setOrigin(0.5)
  }

  private createStatsBreakdown() {
    const { width, height } = this.cameras.main
    const startY = height * 0.54
    const lineHeight = 36

    const mins = Math.floor(this.results.timeSeconds / 60)
    const secs = this.results.timeSeconds % 60
    const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`

    const config = GRID_CONFIGS[this.results.difficulty]
    const baseScore = config.width * config.height
    const diffMultiplier = DIFFICULTY_MULTIPLIER[this.results.difficulty]
    const timeBonus = this.results.won ? Math.max(0, (MAX_TIME_BONUS - this.results.timeSeconds) * 10) : 0

    const stats = [
      { label: 'Result', value: this.results.won ? 'SUCCESS' : 'FAILED', color: this.results.won ? COLORS.blue : COLORS.red },
      { label: 'Time', value: timeStr, color: COLORS.yellow },
      { label: 'Grid', value: `${config.width}×${config.height}`, color: COLORS.pink },
      { label: 'Difficulty', value: `${this.results.difficulty.toUpperCase()} (×${diffMultiplier})`, color: COLORS.blue },
      { label: 'Time Bonus', value: this.results.won ? `+${timeBonus}` : '-', color: timeBonus > 0 ? COLORS.pink : COLORS.gray },
    ]

    stats.forEach((stat, index) => {
      const y = startY + index * lineHeight

      const labelText = this.add.text(width / 2 - 140, y, stat.label, {
        fontFamily: '"Joti One"',
        fontSize: '20px',
        color: COLORS.gray,
      })
      labelText.setOrigin(0, 0.5)

      const valueText = this.add.text(width / 2 + 140, y, stat.value, {
        fontFamily: '"Joti One"',
        fontSize: '20px',
        color: stat.color,
      })
      valueText.setOrigin(1, 0.5)

      labelText.setAlpha(0)
      valueText.setAlpha(0)
      this.tweens.add({
        targets: [labelText, valueText],
        alpha: 1,
        duration: 300,
        delay: 200 + index * 100,
      })
    })
  }

  private createPlayAgainButton() {
    const { width, height } = this.cameras.main
    const buttonY = height * 0.88
    const btnW = 220
    const btnH = 60

    const playAgainBg = this.add.image(width / 2, buttonY, 'gradientBtnPrimary')
    playAgainBg.setDisplaySize(btnW, btnH)
    const playAgainMask = this.make.graphics({ add: false })
    playAgainMask.fillStyle(0xffffff)
    playAgainMask.fillRoundedRect(width / 2 - btnW / 2, buttonY - btnH / 2, btnW, btnH, 16)
    playAgainBg.setMask(playAgainMask.createGeometryMask())

    const playAgainText = this.add.text(width / 2, buttonY, 'CONTINUE', {
      fontFamily: '"Joti One"',
      fontSize: '28px',
      color: '#121212',
    })
    playAgainText.setOrigin(0.5)

    const playAgainHit = this.add.rectangle(width / 2, buttonY, btnW, btnH, 0x000000, 0)
    playAgainHit.setInteractive({ useHandCursor: true })

    playAgainHit.on('pointerover', () => {
      this.tweens.add({ targets: playAgainText, scale: 1.1, duration: 100 })
    })
    playAgainHit.on('pointerout', () => {
      this.tweens.add({ targets: playAgainText, scale: 1, duration: 100 })
    })
    playAgainHit.on('pointerup', () => {
      console.log('[ResultsScene] CONTINUE button clicked')
      // Report score to Play.fun then restart
      reportGameOver(this.results.score)
      this.scene.start('StartScene')
    })
  }
}
