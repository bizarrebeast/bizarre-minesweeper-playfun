import { Difficulty, GRID_CONFIGS } from '../data/MinesweeperLogic'

// Cyberpunk color palette
const COLORS = {
  pink: '#FF10F0',      // Hot pink
  blue: '#00D4FF',      // Electric blue
  darkBg: '#121212',    // Dark background
  darkCard: '#1a1a2a',  // Card background
  white: '#FFFFFF',
  gray: '#D1D5DB'
}

export class StartScene extends Phaser.Scene {
  private selectedDifficulty: Difficulty = 'easy'
  private diffButtons: { button: Phaser.GameObjects.Graphics, text: Phaser.GameObjects.Text, diff: Difficulty, bg?: Phaser.GameObjects.Image }[] = []
  private statsText!: Phaser.GameObjects.Text

  constructor() {
    super({ key: 'StartScene' })
  }

  init() {
    // Clear state from previous session (important for Remix restarts)
    this.diffButtons = []
    this.selectedDifficulty = 'easy'
  }

  preload() {
    this.load.image('bomb', 'https://remix.gg/blob/added9dc-afbe-49ed-9d03-269a12764316/bizarrebeasts-bomb-NYrCDfCYwrjTAaKGTCODG35qd3jtFP.webp?IkZy')
    this.createGradientTextures()
  }

  private createGradientTextures() {
    this.createGradientTexture('gradientBtn', 280, 70)
    this.createGradientTexture('gradientOption', 130, 60)
    this.createGradientTexture('gradientBorder', 440, 210)
    this.createGradientTextTexture('titleMain', 'Bizarre Sweeper', 64)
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
    gradient.addColorStop(0, COLORS.pink)
    gradient.addColorStop(1, COLORS.blue)

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    this.textures.addCanvas(key, canvas)
  }

  private createGradientTextTexture(key: string, text: string, fontSize: number) {
    // Remove existing texture to handle Remix restarts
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
    gradient.addColorStop(0, COLORS.pink)
    gradient.addColorStop(1, COLORS.blue)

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
    this.createTitle()
    this.createDifficultySelection()
    this.createInfoDisplay()
    this.createPlayButton()
    this.createBranding()
  }

  private createBackground() {
    const { width, height } = this.cameras.main
    const bg = this.add.graphics()
    bg.fillStyle(0x121212, 1)
    bg.fillRect(0, 0, width, height)

    // Cyberpunk grid lines in background
    bg.lineStyle(1, 0x1a1a2a, 0.5)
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

  private createTitle() {
    const { width, height } = this.cameras.main

    // Title at top with more padding
    const titleImg = this.add.image(width / 2, height * 0.11, 'titleMain')
    titleImg.setOrigin(0.5)

    // Big bomb logo centered between title (11%) and difficulty (36%) = 23.5%
    const bombLogo = this.add.image(width / 2, height * 0.235, 'bomb')
    bombLogo.setDisplaySize(140, 140)
    bombLogo.setOrigin(0.5)

    // Subtle bounce animation on bomb
    this.tweens.add({
      targets: bombLogo,
      y: bombLogo.y - 10,
      duration: 1200,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    })
  }

  private createDifficultySelection() {
    const { width, height } = this.cameras.main
    const startY = height * 0.36

    const label = this.add.text(width / 2, startY, 'SELECT DIFFICULTY', {
      fontFamily: '"Joti One"',
      fontSize: '28px',
      color: COLORS.blue,
    })
    label.setOrigin(0.5)

    const difficulties: { diff: Difficulty, label: string }[] = [
      { diff: 'easy', label: 'Easy' },
      { diff: 'medium', label: 'Medium' },
      { diff: 'hard', label: 'Hard' },
    ]
    const buttonWidth = 130
    const buttonHeight = 60
    const gap = 16
    const totalWidth = difficulties.length * buttonWidth + (difficulties.length - 1) * gap
    const startX = width / 2 - totalWidth / 2 + buttonWidth / 2

    difficulties.forEach((item, index) => {
      const x = startX + index * (buttonWidth + gap)
      const y = startY + 55

      const gradientBg = this.add.image(x, y, 'gradientOption')
      gradientBg.setVisible(false)

      const maskGraphics = this.make.graphics({ add: false })
      maskGraphics.fillStyle(0xffffff)
      maskGraphics.fillRoundedRect(x - buttonWidth / 2, y - buttonHeight / 2, buttonWidth, buttonHeight, 16)
      gradientBg.setMask(maskGraphics.createGeometryMask())

      const button = this.add.graphics()

      const text = this.add.text(x, y, item.label, {
        fontFamily: '"Joti One"',
        fontSize: '28px',
        color: COLORS.pink,
      })
      text.setOrigin(0.5)

      const hitArea = this.add.rectangle(x, y, buttonWidth, buttonHeight, 0x000000, 0)
      hitArea.setInteractive({ useHandCursor: true })
      hitArea.on('pointerdown', () => {
        this.selectedDifficulty = item.diff
        this.updateDifficultySelection()
        this.updateStats()
      })

      this.diffButtons.push({ button, text, diff: item.diff, bg: gradientBg })
    })

    this.updateDifficultySelection()
  }

  private updateDifficultySelection() {
    const buttonWidth = 130
    const buttonHeight = 60
    this.diffButtons.forEach(({ button, text, diff, bg }) => {
      const isSelected = diff === this.selectedDifficulty
      const x = text.x
      const y = text.y

      button.clear()
      if (isSelected) {
        bg?.setVisible(true)
        text.setColor('#121212')
      } else {
        bg?.setVisible(false)
        button.lineStyle(3, 0x00D4FF, 1)
        button.strokeRoundedRect(x - buttonWidth / 2, y - buttonHeight / 2, buttonWidth, buttonHeight, 16)
        text.setColor(COLORS.pink)
      }
    })
  }

  private createInfoDisplay() {
    const { width, height } = this.cameras.main
    const cardY = height * 0.60
    const cardW = 440
    const cardH = 200
    const borderWidth = 3

    const gradientBorder = this.add.image(width / 2, cardY, 'gradientBorder')
    gradientBorder.setDisplaySize(cardW, cardH)

    const maskGraphics = this.make.graphics({ add: false })
    maskGraphics.fillStyle(0xffffff)
    maskGraphics.fillRoundedRect(width / 2 - cardW / 2, cardY - cardH / 2, cardW, cardH, 20)
    gradientBorder.setMask(maskGraphics.createGeometryMask())

    const innerCard = this.add.graphics()
    innerCard.fillStyle(0x1a1a2a, 1)
    innerCard.fillRoundedRect(
      width / 2 - cardW / 2 + borderWidth,
      cardY - cardH / 2 + borderWidth,
      cardW - borderWidth * 2,
      cardH - borderWidth * 2,
      17
    )

    const instructionText = this.add.text(width / 2, cardY - 50, 'Reveal all safe cells\nwithout hitting a bomb!', {
      fontFamily: '"Joti One"',
      fontSize: '22px',
      color: COLORS.white,
      align: 'center',
      lineSpacing: 6,
    })
    instructionText.setOrigin(0.5)

    // Controls with symbols - line 1
    const controls1 = this.add.text(width / 2, cardY + 2, '👆 Tap to reveal', {
      fontFamily: '"Joti One"',
      fontSize: '18px',
      color: COLORS.blue,
      align: 'center',
    })
    controls1.setOrigin(0.5)

    // Controls line 2 with yellow ? - properly centered
    const controls2 = this.add.text(0, cardY + 26, '👇 Long press → 🚩 or ', {
      fontFamily: '"Joti One"',
      fontSize: '18px',
      color: COLORS.blue,
    })
    const questionMark = this.add.text(0, cardY + 26, '?', {
      fontFamily: '"Joti One"',
      fontSize: '20px',
      color: '#FFE135',  // Yellow
    })
    // Calculate total width and center both elements
    const totalWidth = controls2.width + questionMark.width
    const startX = width / 2 - totalWidth / 2
    controls2.setPosition(startX, cardY + 26)
    controls2.setOrigin(0, 0.5)
    questionMark.setPosition(startX + controls2.width, cardY + 26)
    questionMark.setOrigin(0, 0.5)

    const config = GRID_CONFIGS[this.selectedDifficulty]
    this.statsText = this.add.text(width / 2, cardY + 60, `${config.width}×${config.height} grid • ${config.mines} bombs`, {
      fontFamily: '"Joti One"',
      fontSize: '18px',
      color: COLORS.pink,
      align: 'center',
    })
    this.statsText.setOrigin(0.5)
  }

  private updateStats() {
    const config = GRID_CONFIGS[this.selectedDifficulty]
    this.statsText.setText(`${config.width}×${config.height} grid • ${config.mines} bombs`)
  }

  private createPlayButton() {
    const { width, height } = this.cameras.main
    const buttonY = height * 0.82
    const btnW = 280
    const btnH = 70

    const buttonBg = this.add.image(width / 2, buttonY, 'gradientBtn')

    const maskGraphics = this.make.graphics({ add: false })
    maskGraphics.fillStyle(0xffffff)
    maskGraphics.fillRoundedRect(width / 2 - btnW / 2, buttonY - btnH / 2, btnW, btnH, 20)
    buttonBg.setMask(maskGraphics.createGeometryMask())

    const buttonText = this.add.text(width / 2, buttonY, 'PLAY', {
      fontFamily: '"Joti One"',
      fontSize: '48px',
      color: '#121212',
    })
    buttonText.setOrigin(0.5)

    const hitArea = this.add.rectangle(width / 2, buttonY, btnW, btnH, 0x000000, 0)
    hitArea.setInteractive({ useHandCursor: true })

    hitArea.on('pointerover', () => {
      this.tweens.add({ targets: buttonText, scale: 1.1, duration: 100 })
    })

    hitArea.on('pointerout', () => {
      this.tweens.add({ targets: buttonText, scale: 1, duration: 100 })
    })

    hitArea.on('pointerdown', () => {
      this.tweens.add({
        targets: buttonText,
        scale: 0.9,
        duration: 50,
        onComplete: () => {
          this.scene.start('MinesweeperGameScene', {
            difficulty: this.selectedDifficulty
          })
        }
      })
    })
  }

  private createBranding() {
    const { width, height } = this.cameras.main

    const branding = this.add.text(width / 2, height * 0.93, 'A BizarreBeasts ($BB) Game', {
      fontFamily: '"Joti One"',
      fontSize: '20px',
      color: COLORS.blue,
    })
    branding.setOrigin(0.5)
  }
}
